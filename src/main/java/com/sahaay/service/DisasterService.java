package com.sahaay.service;

import com.sahaay.config.Db;
import com.sahaay.util.Fmt;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Declared incidents (disasters), their needs and the incident summary. */
public final class DisasterService {
    /** Used for the human-readable "declared" label. Override with SAHAAY_TZ. */
    private static final ZoneId DISPLAY_ZONE = ZoneId.of(System.getenv().getOrDefault("SAHAAY_TZ", "Asia/Kolkata"));
    private static final DateTimeFormatter LABEL = DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm", Locale.ENGLISH);

    private static final String DISASTER_SQL =
            "SELECT disaster_id, name, type, region, summary, status, declared_by, declared_at, closed_at FROM disasters";

    private DisasterService() {}

    private static Map<String, Object> enrich(Map<String, Object> row) {
        Instant declared = Fmt.instant((String) row.get("declaredAt"));
        Instant end = row.get("closedAt") == null ? Instant.now() : Fmt.instant((String) row.get("closedAt"));
        row.put("declaredLabel", LABEL.format(declared.atZone(DISPLAY_ZONE)));
        row.put("elapsedMinutes", Math.max(0, (end.toEpochMilli() - declared.toEpochMilli()) / 60000));
        return row;
    }

    private static Map<String, Object> byId(long id) {
        Map<String, Object> row = Db.one(DISASTER_SQL + " WHERE disaster_id = ?", id);
        return row == null ? null : enrich(row);
    }

    public static Map<String, Object> active() {
        Map<String, Object> row = Db.one(DISASTER_SQL
                + " WHERE status = 'Active' ORDER BY declared_at DESC LIMIT 1");
        return row == null ? null : enrich(row);
    }

    public static List<Map<String, Object>> all() {
        List<Map<String, Object>> rows = Db.query(DISASTER_SQL
                + " ORDER BY (status = 'Active') DESC, declared_at DESC");
        return rows.stream().map(DisasterService::enrich).collect(Collectors.toList());
    }

    public static Map<String, Object> create(String name, String type, String region, String summary, int declaredBy) {
        long id = Db.tx(c -> Db.insert(c,
                "INSERT INTO disasters (name, type, region, summary, status, declared_by, declared_at) "
                        + "VALUES (?, ?, ?, ?, 'Active', ?, ?)",
                name.trim(), type, region.trim(), Fmt.blankToNull(summary), declaredBy, Instant.now()));
        return byId(id);
    }

    /** Closes an active incident. Returns null when there is no active incident with that id. */
    public static Map<String, Object> close(int disasterId) {
        int updated = Db.tx(c -> Db.update(c,
                "UPDATE disasters SET status = 'Closed', closed_at = ? WHERE disaster_id = ? AND status = 'Active'",
                Instant.now(), disasterId));
        return updated == 0 ? null : byId(disasterId);
    }

    /** Incident summary: needs, deliveries, volunteers and money raised for one disaster. */
    public static Map<String, Object> detail(int disasterId) {
        Map<String, Object> incident = byId(disasterId);
        if (incident == null) return null;

        List<Map<String, Object>> incidentNeeds = CatalogService.requirements(false).stream()
                .filter(r -> Integer.valueOf(disasterId).equals(r.get("disasterId")))
                .collect(Collectors.toList());
        List<Map<String, Object>> openNeeds = incidentNeeds.stream()
                .filter(r -> !"Fulfilled".equals(r.get("status")))
                .collect(Collectors.toList());

        Set<Object> needIds = new HashSet<>();
        for (Map<String, Object> r : incidentNeeds) needIds.add(r.get("requirementId"));
        List<Map<String, Object>> deliveries = FieldService.distributions(null).stream()
                .filter(dl -> needIds.contains(dl.get("requirementId")))
                .collect(Collectors.toList());
        Set<Object> volunteers = new HashSet<>();
        for (Map<String, Object> dl : deliveries) volunteers.add(dl.get("volunteerId"));

        double cashRaised = CatalogService.campaigns().stream()
                .filter(c -> Integer.valueOf(disasterId).equals(c.get("disasterId")))
                .mapToDouble(c -> Fmt.dbl(c.get("raisedAmount"))).sum();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("cashRaised", cashRaised);
        stats.put("totalNeeds", incidentNeeds.size());
        stats.put("openNeeds", openNeeds.size());
        stats.put("deliveries", deliveries.size());
        stats.put("volunteers", volunteers.size());

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("incident", incident);
        out.put("stats", stats);
        out.put("needs", openNeeds);
        out.put("deliveries", new ArrayList<>(deliveries.subList(0, Math.min(10, deliveries.size()))));
        return out;
    }
}
