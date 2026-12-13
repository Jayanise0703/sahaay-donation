package com.sahaay.service;

import com.sahaay.config.DataAccessException;
import com.sahaay.config.Db;
import com.sahaay.util.Fmt;

import java.sql.Connection;
import java.sql.SQLException;
import java.text.Collator;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/** Volunteer deliveries, donation traceability, offline field sync and the donor impact trail. */
public final class FieldService {
    private static final Pattern CLIENT_ID = Pattern.compile("^[A-Za-z0-9-]{8,64}$");
    private static final Collator COLLATOR = Collator.getInstance(Locale.ENGLISH);

    private static final String DISTRIBUTION_SQL =
            "SELECT dl.log_id, dl.donation_id, dl.requirement_id, dl.volunteer_id, "
                    + "COALESCE(u.full_name, 'Unknown') AS volunteer_name, "
                    + "COALESCE(r.location, 'Field Site') AS location, "
                    + "COALESCE(r.item_name, 'Relief Item') AS item_name, "
                    + "dl.quantity_distributed, dl.notes, dl.distributed_at, dl.client_uuid, dl.recorded_at "
                    + "FROM distribution_log dl "
                    + "LEFT JOIN users u ON u.user_id = dl.volunteer_id "
                    + "LEFT JOIN requirements r ON r.requirement_id = dl.requirement_id";

    private FieldService() {}

    // ---------- reads ----------

    /** All deliveries, or only those by one volunteer. Newest first. */
    public static List<Map<String, Object>> distributions(Integer volunteerId) {
        String sql = DISTRIBUTION_SQL + (volunteerId == null ? "" : " WHERE dl.volunteer_id = ?")
                + " ORDER BY dl.distributed_at DESC, dl.log_id DESC";
        return volunteerId == null ? Db.query(sql) : Db.query(sql, volunteerId);
    }

    static Map<String, Object> distributionById(Connection c, long logId) throws SQLException {
        return Db.one(c, DISTRIBUTION_SQL + " WHERE dl.log_id = ?", logId);
    }

    /** In-kind donations that still have goods to deliver, for the volunteer's trace picker. */
    public static List<Map<String, Object>> traceableDonations() {
        List<Map<String, Object>> rows = Db.query(
                "SELECT d.donation_id, d.item_name, d.amount_or_quantity, "
                        + "COALESCE((SELECT SUM(quantity_distributed) FROM distribution_log WHERE donation_id = d.donation_id), 0) "
                        + "AS delivered FROM donations d WHERE d.type = 'Kind' AND d.item_name IS NOT NULL");
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            double remaining = Math.max(0, Fmt.dbl(r.get("amountOrQuantity")) - Fmt.dbl(r.get("delivered")));
            if (remaining > 0) {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("donationId", r.get("donationId"));
                item.put("itemName", r.get("itemName"));
                item.put("remaining", remaining);
                out.add(item);
            }
        }
        out.sort(Comparator.comparing((Map<String, Object> m) -> (String) m.get("itemName"), COLLATOR)
                .thenComparing(m -> ((Number) m.get("donationId")).intValue()));
        return out;
    }

    /** Every in-kind donation of a donor with its delivery stops, newest donation first. */
    public static List<Map<String, Object>> trailsForDonor(int donorId) {
        List<Map<String, Object>> trails = new ArrayList<>();
        for (Map<String, Object> d : CatalogService.donations(donorId)) {
            if (!"Kind".equals(d.get("type"))) continue;
            long donationId = ((Number) d.get("donationId")).longValue();
            String fallbackItem = Fmt.str(d, "itemName");
            List<Map<String, Object>> stops = Db.query(
                    "SELECT dl.distributed_at, dl.quantity_distributed, dl.notes, "
                            + "COALESCE(u.full_name, 'Unknown') AS volunteer_name, "
                            + "COALESCE(r.location, 'Field Camp') AS location, "
                            + "COALESCE(r.item_name, ?, 'Goods') AS need_item "
                            + "FROM distribution_log dl "
                            + "LEFT JOIN users u ON u.user_id = dl.volunteer_id "
                            + "LEFT JOIN requirements r ON r.requirement_id = dl.requirement_id "
                            + "WHERE dl.donation_id = ? ORDER BY dl.distributed_at ASC, dl.log_id ASC",
                    fallbackItem, donationId);
            List<Map<String, Object>> trailStops = new ArrayList<>();
            double delivered = 0;
            for (Map<String, Object> s : stops) {
                double qty = Fmt.dbl(s.get("quantityDistributed"));
                delivered += qty;
                Map<String, Object> stop = new LinkedHashMap<>();
                stop.put("location", s.get("location"));
                stop.put("needItem", s.get("needItem"));
                stop.put("quantity", qty);
                stop.put("deliveredAt", s.get("distributedAt"));
                stop.put("volunteerName", s.get("volunteerName"));
                stop.put("notes", s.get("notes"));
                trailStops.add(stop);
            }
            double amount = Fmt.dbl(d.get("amountOrQuantity"));
            String status = delivered <= 0 ? "Received" : delivered >= amount ? "Delivered" : "Allocated";
            Map<String, Object> trail = new LinkedHashMap<>();
            trail.put("donationId", donationId);
            trail.put("itemName", fallbackItem == null ? "Goods" : fallbackItem);
            trail.put("amount", amount);
            trail.put("delivered", delivered);
            trail.put("remaining", Math.max(0, amount - delivered));
            trail.put("status", status);
            trail.put("progressPercent", Fmt.pctWhole(delivered, amount));
            trail.put("donationDate", d.get("donationDate"));
            trail.put("campaignName", d.get("campaignName"));
            trail.put("stops", trailStops);
            trails.add(trail);
        }
        return trails;
    }

    // ---------- traceability ----------

    /** Returns null when the delivery may be traced to the donation, otherwise the reason it may not. */
    static String checkTrace(Connection c, int donationId, int requirementId, double quantity) throws SQLException {
        Map<String, Object> d = Db.one(c,
                "SELECT item_name, amount_or_quantity FROM donations "
                        + "WHERE donation_id = ? AND type = 'Kind' AND item_name IS NOT NULL", donationId);
        if (d == null) return "That in-kind donation does not exist.";
        Map<String, Object> req = Db.one(c, "SELECT item_name FROM requirements WHERE requirement_id = ?", requirementId);
        if (req == null) return "That need no longer exists.";
        String donationItem = (String) d.get("itemName");
        String needItem = (String) req.get("itemName");
        if (!donationItem.equalsIgnoreCase(needItem)) {
            return "Donation #" + donationId + " is " + donationItem + ", not " + needItem + ".";
        }
        double amount = Fmt.dbl(d.get("amountOrQuantity"));
        double delivered = deliveredFor(c, donationId);
        if (delivered + quantity > amount) {
            return "Donation #" + donationId + " has only " + Fmt.num(amount - delivered) + " units left.";
        }
        return null;
    }

    private static double deliveredFor(Connection c, long donationId) throws SQLException {
        Map<String, Object> row = Db.one(c,
                "SELECT COALESCE(SUM(quantity_distributed), 0) AS total FROM distribution_log WHERE donation_id = ?",
                donationId);
        return row == null ? 0 : Fmt.dbl(row.get("total"));
    }

    /** Keeps donations.status in step with the deliveries traced to it. */
    static void refreshDonationStatus(Connection c, long donationId) throws SQLException {
        Map<String, Object> d = Db.one(c, "SELECT amount_or_quantity FROM donations WHERE donation_id = ?", donationId);
        if (d == null) return;
        double delivered = deliveredFor(c, donationId);
        String status = delivered >= Fmt.dbl(d.get("amountOrQuantity")) ? "Delivered"
                : delivered > 0 ? "Allocated" : "Received";
        Db.update(c, "UPDATE donations SET status = ? WHERE donation_id = ?", status, donationId);
    }

    /** Trigger 2: deduct from the stock row with the most units, then update the need's fulfilment and status. */
    static void applyDistributionEffects(Connection c, int requirementId, double quantity) throws SQLException {
        Map<String, Object> req = Db.one(c,
                "SELECT item_name, quantity_needed, quantity_fulfilled FROM requirements WHERE requirement_id = ?",
                requirementId);
        if (req == null) return;
        String item = (String) req.get("itemName");
        Map<String, Object> stock = Db.one(c,
                "SELECT item_id FROM inventory WHERE LOWER(item_name) = LOWER(?) "
                        + "ORDER BY quantity DESC, item_id ASC LIMIT 1", item);
        if (stock != null) {
            Db.update(c, "UPDATE inventory SET quantity = GREATEST(quantity - ?, 0), last_updated = ? WHERE item_id = ?",
                    quantity, Instant.now(), stock.get("itemId"));
        }
        double fulfilled = Fmt.dbl(req.get("quantityFulfilled")) + quantity;
        double needed = Fmt.dbl(req.get("quantityNeeded"));
        String status = fulfilled >= needed ? "Fulfilled" : fulfilled > 0 ? "Partially Met" : null;
        if (status == null) {
            Db.update(c, "UPDATE requirements SET quantity_fulfilled = ? WHERE requirement_id = ?", fulfilled, requirementId);
        } else {
            Db.update(c, "UPDATE requirements SET quantity_fulfilled = ?, status = ? WHERE requirement_id = ?",
                    fulfilled, status, requirementId);
        }
    }

    // ---------- writes ----------

    public static Map<String, Object> logDistribution(int requirementId, int volunteerId, double quantity,
                                                      String notes, Integer donationId) {
        long logId = Db.tx(c -> {
            Map<String, Object> req = Db.one(c, "SELECT 1 FROM requirements WHERE requirement_id = ?", requirementId);
            if (req == null) throw ServiceException.bad("Target requirement not found.");
            if (quantity <= 0 || quantity > 100000) {
                throw ServiceException.bad("Quantity must be between 1 and 100,000.");
            }
            if (donationId != null) {
                String problem = checkTrace(c, donationId, requirementId, quantity);
                if (problem != null) throw ServiceException.bad(problem);
            }
            long id = Db.insert(c,
                    "INSERT INTO distribution_log (donation_id, requirement_id, volunteer_id, quantity_distributed, "
                            + "notes, distributed_at) VALUES (?, ?, ?, ?, ?, ?)",
                    donationId, requirementId, volunteerId, quantity, Fmt.blankToNull(notes), Instant.now());
            applyDistributionEffects(c, requirementId, quantity);
            if (donationId != null) refreshDonationStatus(c, donationId);
            return id;
        });
        try (Connection c = Db.connection()) {
            return distributionById(c, logId);
        } catch (SQLException e) {
            throw new DataAccessException("Could not read distribution", e);
        }
    }

    /** Reverses a delivery's effect on stock and the need, then deletes it. */
    public static boolean deleteDistribution(int logId) {
        return Db.tx(c -> {
            Map<String, Object> dl = Db.one(c,
                    "SELECT requirement_id, quantity_distributed, donation_id FROM distribution_log WHERE log_id = ?", logId);
            if (dl == null) return false;
            double qty = Fmt.dbl(dl.get("quantityDistributed"));
            int requirementId = ((Number) dl.get("requirementId")).intValue();
            Map<String, Object> req = Db.one(c,
                    "SELECT item_name, quantity_needed, quantity_fulfilled FROM requirements WHERE requirement_id = ?",
                    requirementId);
            if (req != null) {
                Map<String, Object> stock = Db.one(c,
                        "SELECT item_id FROM inventory WHERE LOWER(item_name) = LOWER(?) ORDER BY item_id LIMIT 1",
                        req.get("itemName"));
                if (stock != null) {
                    Db.update(c, "UPDATE inventory SET quantity = quantity + ?, last_updated = ? WHERE item_id = ?",
                            qty, Instant.now(), stock.get("itemId"));
                }
                double fulfilled = Math.max(0, Fmt.dbl(req.get("quantityFulfilled")) - qty);
                double needed = Fmt.dbl(req.get("quantityNeeded"));
                String status = fulfilled >= needed ? "Fulfilled" : fulfilled > 0 ? "Partially Met" : "Pending";
                Db.update(c, "UPDATE requirements SET quantity_fulfilled = ?, status = ? WHERE requirement_id = ?",
                        fulfilled, status, requirementId);
            }
            Db.update(c, "DELETE FROM distribution_log WHERE log_id = ?", logId);
            if (dl.get("donationId") != null) {
                refreshDonationStatus(c, ((Number) dl.get("donationId")).longValue());
            }
            return true;
        });
    }

    /**
     * Saves offline field entries. Each entry is checked on its own so one bad entry
     * does not block the rest, and the client's clientId prevents double saving.
     */
    public static List<Map<String, Object>> syncFieldEntries(int volunteerId, List<Map<String, Object>> entries) {
        List<Map<String, Object>> results = new ArrayList<>();
        for (Map<String, Object> e : entries) {
            String clientId = (String) e.get("clientId");
            results.add(Db.tx(c -> syncOne(c, volunteerId, e, clientId)));
        }
        return results;
    }

    private static Map<String, Object> result(String clientId, String status, String message) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("clientId", clientId);
        r.put("status", status);
        r.put("message", message);
        return r;
    }

    private static Map<String, Object> syncOne(Connection c, int volunteerId, Map<String, Object> e, String clientId)
            throws SQLException {
        if (clientId == null || !CLIENT_ID.matcher(clientId).matches()) {
            return result(clientId == null ? "" : clientId, "rejected", "Invalid entry identifier.");
        }
        if (Db.one(c, "SELECT 1 FROM distribution_log WHERE client_uuid = ? LIMIT 1", clientId) != null) {
            return result(clientId, "duplicate", "Already saved.");
        }
        double requirementIdValue = Fmt.dbl(e.get("requirementId"));
        boolean integral = !Double.isNaN(requirementIdValue) && requirementIdValue == Math.rint(requirementIdValue);
        Map<String, Object> req = !integral ? null
                : Db.one(c, "SELECT requirement_id FROM requirements WHERE requirement_id = ?", (int) requirementIdValue);
        if (req == null) {
            return result(clientId, "rejected",
                    "That need no longer exists. Remove this entry and log it against a current need.");
        }
        double quantity = Fmt.dbl(e.get("quantity"));
        if (!(quantity > 0) || quantity > 100000) {
            return result(clientId, "rejected", "Quantity must be more than 0 and at most 100,000.");
        }
        String notes = Fmt.blankToNull((String) e.get("notes"));
        if (notes != null && notes.length() > 500) notes = notes.substring(0, 500);
        Instant recorded = parseInstantOrNow((String) e.get("recordedAt"));
        Db.insert(c,
                "INSERT INTO distribution_log (donation_id, requirement_id, volunteer_id, quantity_distributed, "
                        + "notes, distributed_at, client_uuid, recorded_at) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?)",
                (int) requirementIdValue, volunteerId, quantity, notes, Instant.now(), clientId, recorded);
        applyDistributionEffects(c, (int) requirementIdValue, quantity);
        return result(clientId, "saved", "");
    }

    private static Instant parseInstantOrNow(String value) {
        if (value == null || value.isEmpty()) return Instant.now();
        try {
            return Instant.parse(value);
        } catch (RuntimeException ex) {
            return Instant.now();
        }
    }
}
