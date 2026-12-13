package com.sahaay.service;

import com.sahaay.config.Db;
import com.sahaay.util.Fmt;

import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/** Admin statistics, chart data, the distribution plan and the combined admin dashboard. */
public final class AdminService {
    private AdminService() {}

    public static Map<String, Object> stats() {
        return Db.one(
                "SELECT "
                        + "(SELECT COUNT(*) FROM users WHERE active = 1) AS total_users, "
                        + "(SELECT COUNT(*) FROM users WHERE role = 'Donor' AND active = 1) AS total_donors, "
                        + "(SELECT COUNT(*) FROM users WHERE role = 'Volunteer' AND active = 1) AS total_volunteers, "
                        + "(SELECT COUNT(*) FROM donations) AS total_donations, "
                        + "(SELECT COALESCE(SUM(amount_or_quantity), 0) FROM donations WHERE type = 'Cash') AS total_cash_raised, "
                        + "(SELECT COUNT(*) FROM campaigns WHERE status = 'Active') AS active_campaigns, "
                        + "(SELECT COUNT(*) FROM requirements WHERE status <> 'Fulfilled') AS pending_requirements, "
                        + "(SELECT COUNT(*) FROM distribution_log) AS total_distributions, "
                        + "(SELECT COUNT(*) FROM inventory WHERE quantity < min_threshold) AS low_stock_items, "
                        + "(SELECT COUNT(*) FROM organizations) AS total_organizations");
    }

    /** Six-month trends, donation mix, open urgency counts and the top active campaigns. */
    public static Map<String, Object> chartsData() {
        List<Map<String, Object>> donations = CatalogService.donations(null);
        List<Map<String, Object>> requirements = CatalogService.requirements(false);

        List<Map<String, Object>> trends = new ArrayList<>();
        YearMonth now = YearMonth.from(ZonedDateTime.now(ZoneOffset.UTC));
        DateTimeFormatter label = DateTimeFormatter.ofPattern("MMM yyyy", Locale.US);
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = now.minusMonths(i);
            String prefix = ym.toString(); // yyyy-MM
            List<Map<String, Object>> inMonth = donations.stream()
                    .filter(d -> ((String) d.get("donationDate")).startsWith(prefix))
                    .collect(Collectors.toList());
            Map<String, Object> t = new LinkedHashMap<>();
            t.put("month", ym.atDay(1).format(label));
            t.put("cashTotal", sumAmount(inMonth, "Cash"));
            t.put("goodsTotal", sumAmount(inMonth, "Kind"));
            t.put("donationCount", inMonth.size());
            trends.add(t);
        }

        List<Map<String, Object>> donationTypes = new ArrayList<>();
        for (String type : new String[] {"Cash", "Kind"}) {
            Map<String, Object> t = new LinkedHashMap<>();
            t.put("type", type);
            t.put("count", donations.stream().filter(d -> type.equals(d.get("type"))).count());
            t.put("total", sumAmount(donations, type));
            donationTypes.add(t);
        }

        List<Map<String, Object>> urgency = new ArrayList<>();
        for (String level : new String[] {"Critical", "High", "Medium", "Low"}) {
            Map<String, Object> u = new LinkedHashMap<>();
            u.put("urgency", level);
            u.put("count", requirements.stream().filter(r -> level.equals(r.get("urgency"))).count());
            urgency.add(u);
        }

        List<Map<String, Object>> campaignBars = CatalogService.campaigns().stream()
                .filter(c -> "Active".equals(c.get("status")) || "Planning".equals(c.get("status")))
                .sorted(Comparator.comparingDouble((Map<String, Object> c) -> Fmt.dbl(c.get("progressPercent")))
                        .reversed()
                        .thenComparing(Comparator.comparingDouble((Map<String, Object> c) -> Fmt.dbl(c.get("raisedAmount")))
                                .reversed()))
                .limit(8)
                .map(c -> {
                    Map<String, Object> b = new LinkedHashMap<>();
                    b.put("name", c.get("name"));
                    b.put("orgName", c.get("orgName"));
                    b.put("targetAmount", c.get("targetAmount"));
                    b.put("raisedAmount", c.get("raisedAmount"));
                    b.put("progressPct", c.get("progressPercent"));
                    b.put("donationCount", c.get("donationCount"));
                    return b;
                })
                .collect(Collectors.toList());

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("trends", trends);
        out.put("donationTypes", donationTypes);
        out.put("urgency", urgency);
        out.put("campaigns", campaignBars);
        return out;
    }

    private static double sumAmount(List<Map<String, Object>> rows, String type) {
        return rows.stream().filter(d -> type.equals(d.get("type")))
                .mapToDouble(d -> Fmt.dbl(d.get("amountOrQuantity"))).sum();
    }

    /** Ranks open needs by urgency and how much of the stock they can be covered from. */
    public static List<Map<String, Object>> matchingPlan() {
        Map<String, Double> stock = new HashMap<>();
        for (Map<String, Object> item : CatalogService.inventory()) {
            String key = ((String) item.get("itemName")).toLowerCase(Locale.ROOT);
            stock.merge(key, Fmt.dbl(item.get("quantity")), Double::sum);
        }

        List<Map<String, Object>> needs = new ArrayList<>(CatalogService.requirements(false));
        needs.sort(Comparator.comparingLong(r -> ((Number) r.get("requirementId")).longValue()));

        List<Map<String, Object>> plan = new ArrayList<>();
        for (Map<String, Object> r : needs) {
            if ("Fulfilled".equals(r.get("status"))) continue;
            double needed = Fmt.dbl(r.get("quantityNeeded"));
            double fulfilled = Fmt.dbl(r.get("quantityFulfilled"));
            double remaining = needed - fulfilled;
            if (remaining <= 0) continue;

            String item = (String) r.get("itemName");
            double available = stock.getOrDefault(item.toLowerCase(Locale.ROOT), 0.0);
            String urgency = (String) r.get("urgency");
            int urgencyPts = "Critical".equals(urgency) ? 40 : "High".equals(urgency) ? 30
                    : "Medium".equals(urgency) ? 15 : 5;
            double gapRatio = remaining / Math.max(needed, 1);
            double score = urgencyPts + Math.floor(gapRatio * 30);

            String matchType;
            double canFulfill;
            String suggestion;
            if (available >= remaining) {
                matchType = "FULL";
                canFulfill = remaining;
                suggestion = "Can fully fulfill " + Fmt.num(remaining) + " " + item;
            } else if (available > 0) {
                matchType = "PARTIAL";
                canFulfill = available;
                suggestion = "Can provide " + Fmt.num(available) + " of " + Fmt.num(remaining) + " " + item;
                score += 10;
            } else {
                matchType = "NONE";
                canFulfill = 0;
                suggestion = "No stock available for " + item;
                score += 20;
            }

            Map<String, Object> p = new LinkedHashMap<>();
            p.put("requirementId", r.get("requirementId"));
            p.put("location", r.get("location"));
            p.put("itemName", item);
            p.put("urgency", urgency);
            p.put("quantityNeeded", remaining);
            p.put("availableStock", available);
            p.put("canFulfill", canFulfill);
            p.put("matchType", matchType);
            p.put("priorityScore", (int) score);
            p.put("campaignName", r.get("campaignName"));
            p.put("suggestion", suggestion);
            plan.add(p);
        }
        plan.sort(Comparator.comparingInt((Map<String, Object> p) -> (Integer) p.get("priorityScore")).reversed());
        return plan;
    }

    /** Everything the admin console needs in one call. */
    public static Map<String, Object> dashboard() {
        List<Map<String, Object>> distributions = FieldService.distributions(null);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("stats", stats());
        out.put("charts", chartsData());
        out.put("matchingPlan", matchingPlan());
        out.put("donations", CatalogService.donations(null));
        out.put("pendingRequirements", CatalogService.requirements(true));
        out.put("inventory", CatalogService.inventory());
        out.put("recentDistributions", distributions.subList(0, Math.min(20, distributions.size())));
        out.put("campaigns", CatalogService.campaigns());
        out.put("activeDisaster", DisasterService.active());
        return out;
    }
}
