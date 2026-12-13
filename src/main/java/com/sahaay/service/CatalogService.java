package com.sahaay.service;

import com.sahaay.config.Db;
import com.sahaay.config.DataAccessException;
import com.sahaay.util.Fmt;

import java.sql.Connection;
import java.sql.SQLException;
import java.text.Collator;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Campaigns, inventory, requirements and donations (including the donation triggers). */
public final class CatalogService {
    private static final Collator COLLATOR = Collator.getInstance(Locale.ENGLISH);

    private static final String CAMPAIGN_SQL =
            "SELECT c.campaign_id, c.org_id, COALESCE(o.org_name, 'Sahaay Foundation') AS org_name, c.name, "
                    + "c.description, c.target_amount, c.raised_amount, c.start_date, c.end_date, c.status, c.disaster_id, "
                    + "(SELECT COUNT(*) FROM donations d WHERE d.campaign_id = c.campaign_id) AS donation_count "
                    + "FROM campaigns c LEFT JOIN organizations o ON o.org_id = c.org_id";

    private static final String REQUIREMENT_SQL =
            "SELECT r.requirement_id, r.campaign_id, r.disaster_id, r.location, r.item_name, r.quantity_needed, "
                    + "r.quantity_fulfilled, r.urgency, r.status, r.description, r.created_at, c.name AS campaign_name "
                    + "FROM requirements r LEFT JOIN campaigns c ON c.campaign_id = r.campaign_id";

    private static final String DONATION_SQL =
            "SELECT d.donation_id, d.donor_id, COALESCE(u.full_name, 'Unknown') AS donor_name, d.campaign_id, "
                    + "c.name AS campaign_name, d.type, d.item_name, d.amount_or_quantity, d.status, d.notes, "
                    + "d.donation_date, d.transaction_id "
                    + "FROM donations d LEFT JOIN users u ON u.user_id = d.donor_id "
                    + "LEFT JOIN campaigns c ON c.campaign_id = d.campaign_id";

    private CatalogService() {}

    static final Map<String, Integer> URGENCY_RANK = Map.of("Critical", 1, "High", 2, "Medium", 3, "Low", 4);

    // ---------- campaigns ----------

    public static List<Map<String, Object>> campaigns() {
        List<Map<String, Object>> rows = Db.query(CAMPAIGN_SQL + " ORDER BY c.campaign_id");
        for (Map<String, Object> r : rows) {
            r.put("progressPercent", Fmt.pct1(Fmt.dbl(r.get("raisedAmount")), Fmt.dbl(r.get("targetAmount"))));
        }
        return rows;
    }

    // ---------- inventory ----------

    public static String stockStatus(double qty, double min) {
        if (qty <= 0) return "OUT_OF_STOCK";
        if (qty < min) return "CRITICAL";
        if (qty < min * 2) return "LOW";
        return "ADEQUATE";
    }

    public static List<Map<String, Object>> inventory() {
        List<Map<String, Object>> rows = Db.query(
                "SELECT i.item_id, i.warehouse_id, w.name AS warehouse_name, w.location AS warehouse_location, "
                        + "i.item_name, i.category, i.quantity, i.unit, i.min_threshold, i.last_updated "
                        + "FROM inventory i LEFT JOIN warehouses w ON w.warehouse_id = i.warehouse_id");
        for (Map<String, Object> r : rows) {
            r.put("warehouseName", r.get("warehouseName") == null ? "Central Donated Pool" : r.get("warehouseName"));
            r.put("warehouseLocation", r.get("warehouseLocation") == null ? "Unassigned" : r.get("warehouseLocation"));
            r.put("stockStatus", stockStatus(Fmt.dbl(r.get("quantity")), Fmt.dbl(r.get("minThreshold"))));
        }
        rows.sort(Comparator.comparing((Map<String, Object> r) -> (String) r.get("category"), COLLATOR)
                .thenComparing(r -> (String) r.get("itemName"), COLLATOR));
        return rows;
    }

    // ---------- requirements ----------

    public static List<Map<String, Object>> requirements(boolean pendingOnly) {
        List<Map<String, Object>> rows = Db.query(REQUIREMENT_SQL);
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            if (pendingOnly && "Fulfilled".equals(r.get("status"))) continue;
            r.put("campaignName", r.get("campaignName") == null ? "General Relief" : r.get("campaignName"));
            r.put("fulfillmentPercent", Fmt.pct1(Fmt.dbl(r.get("quantityFulfilled")), Fmt.dbl(r.get("quantityNeeded"))));
            out.add(r);
        }
        out.sort(Comparator.comparingInt((Map<String, Object> r) -> URGENCY_RANK.get((String) r.get("urgency")))
                .thenComparingLong(r -> ((Number) r.get("requirementId")).longValue()));
        return out;
    }

    public static Map<String, Object> requirementById(long id) {
        List<Map<String, Object>> rows = Db.query(REQUIREMENT_SQL + " WHERE r.requirement_id = ?", id);
        if (rows.isEmpty()) return null;
        Map<String, Object> r = rows.get(0);
        r.put("campaignName", r.get("campaignName") == null ? "General Relief" : r.get("campaignName"));
        r.put("fulfillmentPercent", Fmt.pct1(Fmt.dbl(r.get("quantityFulfilled")), Fmt.dbl(r.get("quantityNeeded"))));
        return r;
    }

    public static Map<String, Object> addRequirement(String location, String itemName, double quantityNeeded,
                                                     String urgency, Integer campaignId, Integer disasterId,
                                                     String description) {
        long id = Db.tx(c -> Db.insert(c,
                "INSERT INTO requirements (campaign_id, disaster_id, location, item_name, quantity_needed, "
                        + "quantity_fulfilled, urgency, status, description, created_at) "
                        + "VALUES (?, ?, ?, ?, ?, 0, ?, 'Pending', ?, ?)",
                campaignId, disasterId, location.trim(), itemName.trim(), quantityNeeded, urgency,
                Fmt.blankToNull(description), Instant.now()));
        return requirementById(id);
    }

    public static boolean deleteRequirement(int requirementId) {
        return Db.tx(c -> Db.update(c, "DELETE FROM requirements WHERE requirement_id = ?", requirementId) > 0);
    }

    // ---------- donations ----------

    public static List<Map<String, Object>> donations(Integer donorId) {
        String sql = DONATION_SQL + (donorId == null ? "" : " WHERE d.donor_id = ?")
                + " ORDER BY d.donation_date DESC, d.donation_id DESC";
        return donorId == null ? Db.query(sql) : Db.query(sql, donorId);
    }

    public static Map<String, Object> donationById(Connection c, long id) throws SQLException {
        return Db.one(c, DONATION_SQL + " WHERE d.donation_id = ?", id);
    }

    /** Creates a donation and applies the two donation triggers (inventory for goods, raised total for cash). */
    public static Map<String, Object> addDonation(int donorId, String type, double amount, String itemName,
                                                  Integer campaignId, String notes) {
        String kindItem = "Kind".equals(type) ? Fmt.blankToNull(itemName) : null;
        long id = Db.tx(c -> {
            long newId = Db.insert(c,
                    "INSERT INTO donations (donor_id, campaign_id, type, item_name, amount_or_quantity, status, notes, "
                            + "donation_date) VALUES (?, ?, ?, ?, ?, 'Received', ?, ?)",
                    donorId, campaignId, "Kind".equals(type) ? "Kind" : "Cash", kindItem, amount,
                    Fmt.blankToNull(notes), Instant.now());
            if (!"Kind".equals(type)) {
                Db.update(c, "UPDATE donations SET transaction_id = ? WHERE donation_id = ?",
                        String.format("TXN-SHY-%03d", newId), newId);
            }
            if ("Kind".equals(type) && kindItem != null) {
                addToDonatedStock(c, kindItem, amount);
            }
            if (campaignId != null && "Cash".equals(type)) {
                addToCampaignRaised(c, campaignId, amount);
            }
            return newId;
        });
        try (Connection c = Db.connection()) {
            return donationById(c, id);
        } catch (SQLException e) {
            throw new DataAccessException("Could not read donation", e);
        }
    }

    /** Trigger 1: add goods to the central donated stock (creates the row if the item is new). */
    private static void addToDonatedStock(Connection c, String item, double amount) throws SQLException {
        Map<String, Object> existing = Db.one(c,
                "SELECT item_id FROM inventory WHERE LOWER(item_name) = LOWER(?) AND warehouse_id IS NULL "
                        + "ORDER BY item_id LIMIT 1", item);
        if (existing != null) {
            Db.update(c, "UPDATE inventory SET quantity = quantity + ?, last_updated = ? WHERE item_id = ?",
                    amount, Instant.now(), existing.get("itemId"));
        } else {
            Db.insert(c,
                    "INSERT INTO inventory (warehouse_id, item_name, category, quantity, unit, min_threshold, last_updated) "
                            + "VALUES (NULL, ?, 'Donated Goods', ?, 'units', 10, ?)",
                    item, amount, Instant.now());
        }
    }

    /** Adds a cash gift to a campaign and completes it once the target is reached. */
    private static void addToCampaignRaised(Connection c, int campaignId, double amount) throws SQLException {
        Db.update(c, "UPDATE campaigns SET raised_amount = raised_amount + ? WHERE campaign_id = ?", amount, campaignId);
        Map<String, Object> camp = Db.one(c,
                "SELECT target_amount, raised_amount, status FROM campaigns WHERE campaign_id = ?", campaignId);
        if (camp != null) {
            double target = Fmt.dbl(camp.get("targetAmount"));
            double raised = Fmt.dbl(camp.get("raisedAmount"));
            if (raised >= target && target > 0 && "Active".equals(camp.get("status"))) {
                Db.update(c, "UPDATE campaigns SET status = 'Completed' WHERE campaign_id = ?", campaignId);
            }
        }
    }

    /** Reverses a donation's effect on stock and campaign totals, then deletes it. */
    public static boolean deleteDonation(int donationId) {
        return Db.tx(c -> {
            Map<String, Object> d = Db.one(c,
                    "SELECT type, item_name, amount_or_quantity, campaign_id FROM donations WHERE donation_id = ?",
                    donationId);
            if (d == null) return false;
            double amount = Fmt.dbl(d.get("amountOrQuantity"));
            String item = Fmt.str(d, "itemName");
            if ("Kind".equals(d.get("type")) && item != null) {
                Db.update(c, "UPDATE inventory SET quantity = GREATEST(quantity - ?, 0), last_updated = ? "
                        + "WHERE LOWER(item_name) = LOWER(?)", amount, Instant.now(), item);
            }
            if ("Cash".equals(d.get("type")) && d.get("campaignId") != null) {
                int campaignId = ((Number) d.get("campaignId")).intValue();
                Db.update(c, "UPDATE campaigns SET raised_amount = GREATEST(raised_amount - ?, 0) WHERE campaign_id = ?",
                        amount, campaignId);
                Db.update(c, "UPDATE campaigns SET status = 'Active' WHERE campaign_id = ? AND status = 'Completed' "
                        + "AND raised_amount < target_amount", campaignId);
            }
            Db.update(c, "DELETE FROM donations WHERE donation_id = ?", donationId);
            return true;
        });
    }
}
