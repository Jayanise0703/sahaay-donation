package com.sahaay.service;

import com.sahaay.config.Db;
import com.sahaay.util.Fmt;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Map data: warehouse nodes, open need nodes and the best depot for each need. */
public final class AtlasService {
    /** Coordinates for each seeded warehouse. Unknown warehouses use the centre of India. */
    private static final Map<Integer, double[]> WAREHOUSE_COORDS = new LinkedHashMap<>();
    /** Place-name fragments matched against a need's location, first match wins. */
    private static final String[][] LOCATION_COORDS = {
        {"nagaon", "26.348", "92.684"}, {"barpeta", "26.322", "91.006"}, {"cachar", "24.833", "92.779"},
        {"jorhat", "26.757", "94.203"}, {"assam", "26.201", "92.937"}, {"meppadi", "11.558", "76.135"},
        {"chooralmala", "11.503", "76.156"}, {"mundakkai", "11.495", "76.178"}, {"wayanad", "11.685", "76.132"},
        {"imphal", "24.817", "93.936"}, {"churachandpur", "24.333", "93.679"}, {"manipur", "24.663", "93.906"},
        {"madhubani", "26.353", "86.071"}, {"supaul", "26.124", "86.605"}, {"bihar", "25.594", "85.137"},
        {"koraput", "18.813", "82.712"}, {"malkangiri", "18.347", "81.882"}, {"odisha", "20.296", "85.824"},
        {"velachery", "12.975", "80.221"}, {"adyar", "13.001", "80.256"}, {"chennai", "13.082", "80.27"},
        {"chamoli", "30.404", "79.322"}, {"joshimath", "30.555", "79.566"}, {"uttarakhand", "30.066", "79.019"},
    };
    private static final double[] DEFAULT_WAREHOUSE = {21.145, 79.088};
    private static final double[] DEFAULT_LOCATION = {22.5, 79.0};

    static {
        WAREHOUSE_COORDS.put(1, new double[] {13.0285, 77.5197}); // Bengaluru
        WAREHOUSE_COORDS.put(2, new double[] {9.9673, 76.2674});  // Kochi
        WAREHOUSE_COORDS.put(3, new double[] {26.1844, 91.7458}); // Guwahati
        WAREHOUSE_COORDS.put(4, new double[] {28.5355, 77.2732}); // Delhi NCR
        WAREHOUSE_COORDS.put(5, new double[] {13.0067, 80.2206}); // Chennai
        WAREHOUSE_COORDS.put(6, new double[] {20.3282, 85.8189}); // Bhubaneswar
    }

    private AtlasService() {}

    static double[] coordsForLocation(String location) {
        String lower = location.toLowerCase(Locale.ROOT);
        for (String[] c : LOCATION_COORDS) {
            if (lower.contains(c[0])) {
                return new double[] {Double.parseDouble(c[1]), Double.parseDouble(c[2])};
            }
        }
        return DEFAULT_LOCATION;
    }

    /** Great-circle distance in whole kilometres. */
    static long haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double r = 6371;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return Math.round(r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    }

    public static Map<String, Object> atlas() {
        List<Map<String, Object>> inventory = CatalogService.inventory();
        Map<Integer, String> warehouseNames = new LinkedHashMap<>();
        List<Map<String, Object>> warehouseRows = Db.query("SELECT warehouse_id, name, location FROM warehouses ORDER BY warehouse_id");

        List<Map<String, Object>> warehouses = new ArrayList<>();
        for (Map<String, Object> w : warehouseRows) {
            int id = ((Number) w.get("warehouseId")).intValue();
            warehouseNames.put(id, (String) w.get("name"));
            List<Map<String, Object>> items = new ArrayList<>();
            for (Map<String, Object> i : inventory) {
                if (i.get("warehouseId") != null && ((Number) i.get("warehouseId")).intValue() == id) items.add(i);
            }
            double total = items.stream().mapToDouble(i -> Fmt.dbl(i.get("quantity"))).sum();
            long low = items.stream().filter(i -> Fmt.dbl(i.get("quantity")) < Fmt.dbl(i.get("minThreshold"))).count();
            List<Map<String, Object>> top = new ArrayList<>(items);
            top.sort(Comparator.comparingDouble((Map<String, Object> i) -> Fmt.dbl(i.get("quantity"))).reversed());

            double[] coord = WAREHOUSE_COORDS.getOrDefault(id, DEFAULT_WAREHOUSE);
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("warehouseId", id);
            node.put("name", w.get("name"));
            node.put("location", w.get("location"));
            node.put("lat", coord[0]);
            node.put("lng", coord[1]);
            node.put("totalUnits", total);
            node.put("lowStockCount", low);
            List<Map<String, Object>> topItems = new ArrayList<>();
            for (Map<String, Object> i : top.subList(0, Math.min(3, top.size()))) {
                Map<String, Object> t = new LinkedHashMap<>();
                t.put("itemName", i.get("itemName"));
                t.put("quantity", i.get("quantity"));
                t.put("unit", i.get("unit"));
                topItems.add(t);
            }
            node.put("topItems", topItems);
            warehouses.add(node);
        }

        List<Map<String, Object>> needs = new ArrayList<>();
        for (Map<String, Object> r : CatalogService.requirements(false)) {
            if ("Fulfilled".equals(r.get("status"))) continue;
            double[] loc = coordsForLocation((String) r.get("location"));
            double needed = Fmt.dbl(r.get("quantityNeeded"));
            double fulfilled = Fmt.dbl(r.get("quantityFulfilled"));
            double remaining = Math.max(0, needed - fulfilled);

            Map<String, Object> best = null;
            double bestScore = Double.NEGATIVE_INFINITY;
            for (Map<String, Object> stock : inventory) {
                if (stock.get("warehouseId") == null || Fmt.dbl(stock.get("quantity")) <= 0) continue;
                if (!((String) stock.get("itemName")).equalsIgnoreCase((String) r.get("itemName"))) continue;
                int whId = ((Number) stock.get("warehouseId")).intValue();
                double[] whCoord = WAREHOUSE_COORDS.get(whId);
                long dist = whCoord == null ? 900 : haversineKm(whCoord[0], whCoord[1], loc[0], loc[1]);
                double qty = Fmt.dbl(stock.get("quantity"));
                long coverage = Math.min(100, Math.round(qty / Math.max(1, remaining) * 100));
                double score = coverage * 2 - dist * 0.08;
                if (best == null || score > bestScore) {
                    bestScore = score;
                    best = depot(whId, dist, qty, coverage, warehouseNames.getOrDefault(whId, "Regional Hub"));
                }
            }

            Map<String, Object> node = new LinkedHashMap<>();
            node.put("requirementId", r.get("requirementId"));
            node.put("location", r.get("location"));
            node.put("itemName", r.get("itemName"));
            node.put("urgency", r.get("urgency"));
            node.put("remaining", remaining);
            node.put("fulfillmentPercent", needed <= 0 ? 0 : Math.round(fulfilled / needed * 100));
            node.put("campaignName", r.get("campaignName"));
            node.put("disasterId", r.get("disasterId"));
            node.put("lat", loc[0]);
            node.put("lng", loc[1]);
            node.put("bestDepot", best);
            needs.add(node);
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("warehouses", warehouses);
        out.put("needs", needs);
        out.put("activeDisaster", DisasterService.active());
        return out;
    }

    private static Map<String, Object> depot(int warehouseId, long distanceKm, double available,
                                             long coverage, String name) {
        double eta = Math.max(2, Math.round((distanceKm / 42.0 + 1.5) * 10) / 10.0);
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("warehouseId", warehouseId);
        d.put("warehouseName", name);
        d.put("distanceKm", distanceKm);
        d.put("availableStock", available);
        d.put("etaHours", eta);
        d.put("coveragePercent", coverage);
        return d;
    }
}
