package com.sahaay.web;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonParser;
import com.google.gson.JsonPrimitive;
import com.sahaay.config.DataAccessException;
import com.sahaay.service.AdminService;
import com.sahaay.service.AtlasService;
import com.sahaay.service.AuthService;
import com.sahaay.service.CatalogService;
import com.sahaay.service.DisasterService;
import com.sahaay.service.FieldService;
import com.sahaay.service.ServiceException;
import com.sahaay.util.Security;

import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * JSON API under /api/*. Routes, role checks, validation messages and status
 * codes follow the original Express server, so the React UI works unchanged.
 */
@WebServlet(urlPatterns = "/api/*")
public class ApiServlet extends HttpServlet {
    private static final Logger LOG = Logger.getLogger(ApiServlet.class.getName());
    private static final Gson GSON = new GsonBuilder().serializeNulls().create();
    private static final int MAX_BODY_CHARS = 1024 * 1024;
    private static final List<String> DISASTER_TYPES =
            Arrays.asList("Flood", "Earthquake", "Cyclone", "Fire", "Drought", "Pandemic", "Other");
    private static final List<String> URGENCIES = Arrays.asList("Critical", "High", "Medium", "Low");

    private static final Pattern DELETE_ENTITY = Pattern.compile("^/admin/([^/]+)/([^/]+)$");
    private static final Pattern DISASTER_ID = Pattern.compile("^/disasters/([^/]+)$");
    private static final Pattern DISASTER_NEEDS = Pattern.compile("^/disasters/([^/]+)/needs$");
    private static final Pattern DISASTER_CLOSE = Pattern.compile("^/disasters/([^/]+)/close$");

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        handle(req, resp);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        handle(req, resp);
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        handle(req, resp);
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        handle(req, resp);
    }

    private void handle(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        resp.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json");
        int status;
        Object body;
        try {
            Reply reply = route(req);
            status = reply.status;
            body = reply.body;
        } catch (ServiceException e) {
            status = e.getStatus();
            body = error(e.getMessage());
        } catch (DataAccessException | IllegalStateException e) {
            LOG.log(Level.SEVERE, "Request failed: " + req.getMethod() + " " + req.getPathInfo(), e);
            status = 500;
            body = error("Internal server error.");
        } catch (RuntimeException e) {
            LOG.log(Level.SEVERE, "Unexpected error: " + req.getMethod() + " " + req.getPathInfo(), e);
            status = 500;
            body = error("Internal server error.");
        }
        resp.setStatus(status);
        try (PrintWriter out = resp.getWriter()) {
            out.write(GSON.toJson(body));
        }
    }

    private Reply route(HttpServletRequest req) throws IOException {
        String method = req.getMethod();
        String path = req.getPathInfo() == null ? "/" : req.getPathInfo();
        switch (method + " " + path) {
            case "GET /auth/me":            return me(req);
            case "POST /auth/login":        return login(req);
            case "POST /auth/register":     return register(req);
            case "POST /auth/logout":       return logout(req);
            case "PUT /auth/profile":       return profile(req);
            case "GET /public/overview":    return overview();
            case "GET /public/atlas":       return Reply.ok(AtlasService.atlas());
            case "GET /donor/dashboard":    return donorDashboard(req);
            case "POST /donations":         return createDonation(req);
            case "GET /donor/trail":        return donorTrail(req);
            case "GET /volunteer/dashboard": return volunteerDashboard(req);
            case "POST /distributions":     return createDistribution(req);
            case "POST /field/sync":        return fieldSync(req);
            case "GET /admin/dashboard":    return adminDashboard(req);
            case "POST /requirements":      return createRequirement(req);
            case "GET /disasters":          return listDisasters();
            case "POST /disasters":         return createDisaster(req);
            default:
                break;
        }
        Matcher m;
        if ("DELETE".equals(method) && (m = DELETE_ENTITY.matcher(path)).matches()) {
            return deleteEntity(req, m.group(1), m.group(2));
        }
        if ("GET".equals(method) && (m = DISASTER_ID.matcher(path)).matches()) {
            return getDisaster(m.group(1));
        }
        if ("POST".equals(method) && (m = DISASTER_NEEDS.matcher(path)).matches()) {
            return createNeed(req, m.group(1));
        }
        if ("POST".equals(method) && (m = DISASTER_CLOSE.matcher(path)).matches()) {
            return closeDisaster(req, m.group(1));
        }
        throw ServiceException.notFound("Not found.");
    }

    // ---------- auth ----------

    private Reply me(HttpServletRequest req) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("user", currentUser(req));
        out.put("activeDisaster", DisasterService.active());
        return Reply.ok(out);
    }

    private Reply login(HttpServletRequest req) throws IOException {
        JsonObject b = body(req);
        String username = stringOr(b, "username", "");
        String password = stringOr(b, "password", "");
        if (username.trim().isEmpty() || password.isEmpty()) {
            throw ServiceException.bad("Username and password are required.");
        }
        Map<String, Object> user = AuthService.authenticate(username, password);
        if (user == null) {
            throw new ServiceException(401, "Invalid username or password.");
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("token", Security.issueToken(AuthService.secret(), userId(user)));
        out.put("user", user);
        return Reply.ok(out);
    }

    private Reply register(HttpServletRequest req) throws IOException {
        JsonObject b = body(req);
        Map<String, Object> user = AuthService.register(
                stringOr(b, "fullName", ""),
                stringOr(b, "username", ""),
                stringOr(b, "email", ""),
                stringOr(b, "password", ""),
                stringOr(b, "role", ""),
                truthy(b, "phone") ? stringOr(b, "phone", null) : null);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("token", Security.issueToken(AuthService.secret(), userId(user)));
        out.put("user", user);
        return Reply.created(out);
    }

    private Reply logout(HttpServletRequest req) {
        Security.revoke(bearerToken(req));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        return Reply.ok(out);
    }

    private Reply profile(HttpServletRequest req) throws IOException {
        Map<String, Object> current = requireRole(req);
        JsonObject b = body(req);
        Map<String, Object> user = AuthService.updateProfile(
                userId(current),
                stringOr(b, "fullName", ""),
                stringOr(b, "email", ""),
                truthy(b, "phone") ? stringOr(b, "phone", null) : null,
                truthy(b, "address") ? stringOr(b, "address", null) : null,
                truthy(b, "newPassword") ? stringOr(b, "newPassword", null) : null);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("user", user);
        return Reply.ok(out);
    }

    // ---------- public ----------

    private Reply overview() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("activeDisaster", DisasterService.active());
        out.put("campaigns", CatalogService.campaigns());
        out.put("stats", AdminService.stats());
        out.put("atlas", AtlasService.atlas());
        return Reply.ok(out);
    }

    // ---------- donor ----------

    private Reply donorDashboard(HttpServletRequest req) {
        Map<String, Object> user = requireRole(req, "Donor", "Admin");
        List<Map<String, Object>> active = new ArrayList<>();
        for (Map<String, Object> c : CatalogService.campaigns()) {
            if ("Active".equals(c.get("status"))) active.add(c);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("myDonations", CatalogService.donations(userId(user)));
        out.put("activeCampaigns", active);
        out.put("activeDisaster", DisasterService.active());
        return Reply.ok(out);
    }

    private Reply createDonation(HttpServletRequest req) throws IOException {
        Map<String, Object> user = requireRole(req, "Donor", "Admin");
        JsonObject b = body(req);
        String type = "Kind".equals(str(b, "type")) ? "Kind" : "Cash";
        double amount = number(b, "amountOrQuantity");
        String itemName = str(b, "itemName") == null ? "" : str(b, "itemName").trim();
        Integer campaignId = null;
        if (truthy(b, "campaignId") && Double.isFinite(number(b, "campaignId"))) {
            campaignId = (int) number(b, "campaignId");
        }
        String notes = str(b, "notes");

        if (!Double.isFinite(amount) || amount <= 0 || amount > 50_000_000) {
            throw ServiceException.bad("Amount or quantity must be greater than zero.");
        }
        if ("Kind".equals(type) && itemName.isEmpty()) {
            throw ServiceException.bad("Please specify the relief item name for an in-kind donation.");
        }
        Map<String, Object> donation = CatalogService.addDonation(
                userId(user), type, amount, "Kind".equals(type) ? itemName : null, campaignId, notes);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("donation", donation);
        return Reply.created(out);
    }

    private Reply donorTrail(HttpServletRequest req) {
        Map<String, Object> user = requireRole(req, "Donor", "Admin");
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("trails", FieldService.trailsForDonor(userId(user)));
        out.put("activeDisaster", DisasterService.active());
        return Reply.ok(out);
    }

    // ---------- volunteer / field ----------

    private Reply volunteerDashboard(HttpServletRequest req) {
        Map<String, Object> user = requireRole(req, "Volunteer", "Admin");
        List<Map<String, Object>> recent = CatalogService.donations(null);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("pendingRequirements", CatalogService.requirements(true));
        out.put("traceableDonations", FieldService.traceableDonations());
        out.put("myDistributions", FieldService.distributions("Volunteer".equals(user.get("role")) ? userId(user) : null));
        out.put("recentDonations", new ArrayList<>(recent.subList(0, Math.min(12, recent.size()))));
        out.put("inventory", CatalogService.inventory());
        out.put("activeDisaster", DisasterService.active());
        return Reply.ok(out);
    }

    private Reply createDistribution(HttpServletRequest req) throws IOException {
        Map<String, Object> user = requireRole(req, "Volunteer", "Admin");
        JsonObject b = body(req);
        double requirementId = number(b, "requirementId");
        double quantity = number(b, "quantity");
        Integer donationId = null;
        if (truthy(b, "donationId") && Double.isFinite(number(b, "donationId"))) {
            donationId = (int) number(b, "donationId");
        }
        String notes = str(b, "notes");
        if (!Double.isFinite(requirementId) || requirementId <= 0) {
            throw ServiceException.bad("Please select a valid target requirement.");
        }
        if (!Double.isFinite(quantity) || quantity <= 0) {
            throw ServiceException.bad("Please enter a valid positive quantity.");
        }
        Map<String, Object> log = FieldService.logDistribution(
                (int) requirementId, userId(user), quantity, notes, donationId);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("log", log);
        return Reply.created(out);
    }

    private Reply fieldSync(HttpServletRequest req) throws IOException {
        Map<String, Object> user = requireRole(req, "Volunteer", "Admin");
        JsonObject b = body(req);
        List<Map<String, Object>> entries = new ArrayList<>();
        JsonElement raw = b.get("entries");
        if (raw != null && raw.isJsonArray()) {
            JsonArray array = raw.getAsJsonArray();
            for (JsonElement el : array) {
                JsonObject e = el.isJsonObject() ? el.getAsJsonObject() : new JsonObject();
                Map<String, Object> entry = new LinkedHashMap<>();
                entry.put("clientId", stringOr(e, "clientId", ""));
                entry.put("requirementId", number(e, "requirementId"));
                entry.put("quantity", number(e, "quantity"));
                entry.put("notes", truthy(e, "notes") ? stringOr(e, "notes", null) : null);
                entry.put("recordedAt", truthy(e, "recordedAt") ? stringOr(e, "recordedAt", null) : null);
                entries.add(entry);
            }
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("results", FieldService.syncFieldEntries(userId(user), entries));
        return Reply.ok(out);
    }

    // ---------- admin ----------

    private Reply adminDashboard(HttpServletRequest req) {
        requireRole(req, "Admin");
        return Reply.ok(AdminService.dashboard());
    }

    private Reply createRequirement(HttpServletRequest req) throws IOException {
        requireRole(req, "Admin");
        JsonObject b = body(req);
        String location = trimmed(str(b, "location"));
        String itemName = trimmed(str(b, "itemName"));
        double quantityNeeded = number(b, "quantityNeeded");
        String urgency = URGENCIES.contains(str(b, "urgency")) ? str(b, "urgency") : "Medium";
        Integer campaignId = truthy(b, "campaignId") ? (int) number(b, "campaignId") : null;
        Integer disasterId = truthy(b, "disasterId") ? (int) number(b, "disasterId") : null;
        String description = str(b, "description");
        if (location.isEmpty() || itemName.isEmpty() || !Double.isFinite(quantityNeeded) || quantityNeeded <= 0) {
            throw ServiceException.bad("Location, item name, and a positive quantity are required.");
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("requirement", CatalogService.addRequirement(
                location, itemName, quantityNeeded, urgency, campaignId, disasterId, description));
        return Reply.created(out);
    }

    private Reply deleteEntity(HttpServletRequest req, String entity, String idText) {
        requireRole(req, "Admin");
        double id = parseNumber(idText);
        if (!Double.isFinite(id)) {
            throw ServiceException.bad("Invalid identifier.");
        }
        boolean deleted;
        switch (entity) {
            case "donation":     deleted = CatalogService.deleteDonation((int) id); break;
            case "requirement":  deleted = CatalogService.deleteRequirement((int) id); break;
            case "distribution": deleted = FieldService.deleteDistribution((int) id); break;
            default:
                throw ServiceException.bad("Unsupported delete target.");
        }
        if (!deleted) {
            throw ServiceException.notFound("Record not found.");
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        return Reply.ok(out);
    }

    // ---------- disasters ----------

    private Reply listDisasters() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("disasters", DisasterService.all());
        out.put("activeDisaster", DisasterService.active());
        return Reply.ok(out);
    }

    private Reply createDisaster(HttpServletRequest req) throws IOException {
        Map<String, Object> user = requireRole(req, "Admin");
        JsonObject b = body(req);
        String name = trimmed(str(b, "name"));
        String region = trimmed(str(b, "region"));
        String summary = str(b, "summary");
        String type = DISASTER_TYPES.contains(str(b, "type")) ? str(b, "type") : "Flood";
        if (name.isEmpty() || region.isEmpty()) {
            throw ServiceException.bad("Incident name and region are required.");
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("disaster", DisasterService.create(name, type, region, summary, userId(user)));
        return Reply.created(out);
    }

    private Reply getDisaster(String idText) {
        double id = parseNumber(idText);
        if (!Double.isFinite(id)) {
            throw ServiceException.bad("Invalid disaster identifier.");
        }
        Map<String, Object> detail = DisasterService.detail((int) id);
        if (detail == null) {
            throw ServiceException.notFound("Incident not found.");
        }
        Map<String, Object> out = new LinkedHashMap<>(detail);
        out.put("campaigns", CatalogService.campaigns());
        out.put("activeDisaster", DisasterService.active());
        return Reply.ok(out);
    }

    private Reply createNeed(HttpServletRequest req, String idText) throws IOException {
        requireRole(req, "Admin");
        JsonObject b = body(req);
        double disasterId = parseNumber(idText);
        String location = trimmed(str(b, "location"));
        String itemName = trimmed(str(b, "itemName"));
        double quantityNeeded = number(b, "quantityNeeded");
        String urgency = URGENCIES.contains(str(b, "urgency")) ? str(b, "urgency") : "Critical";
        Integer campaignId = truthy(b, "campaignId") ? (int) number(b, "campaignId") : null;
        String description = str(b, "description");
        if (!Double.isFinite(disasterId) || location.isEmpty() || itemName.isEmpty()
                || !Double.isFinite(quantityNeeded) || quantityNeeded <= 0) {
            throw ServiceException.bad("Location, item, and a positive quantity are required.");
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("requirement", CatalogService.addRequirement(
                location, itemName, quantityNeeded, urgency, campaignId, (int) disasterId, description));
        return Reply.created(out);
    }

    private Reply closeDisaster(HttpServletRequest req, String idText) {
        requireRole(req, "Admin");
        double id = parseNumber(idText);
        Map<String, Object> closed = Double.isFinite(id) ? DisasterService.close((int) id) : null;
        if (closed == null) {
            throw ServiceException.notFound("Active incident not found.");
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("incident", closed);
        return Reply.ok(out);
    }

    // ---------- helpers ----------

    private static Map<String, Object> currentUser(HttpServletRequest req) {
        String token = bearerToken(req);
        Integer userId = Security.verifyToken(AuthService.secret(), token);
        return userId == null ? null : AuthService.getUserById(userId);
    }

    private static Map<String, Object> requireRole(HttpServletRequest req, String... roles) {
        Map<String, Object> user = currentUser(req);
        if (user == null) {
            throw new ServiceException(401, "Authentication required.");
        }
        if (roles.length > 0 && !Arrays.asList(roles).contains(user.get("role"))) {
            throw new ServiceException(403, "You do not have permission for this action.");
        }
        return user;
    }

    private static String bearerToken(HttpServletRequest req) {
        String auth = req.getHeader("Authorization");
        if (auth == null || !auth.startsWith("Bearer ")) return null;
        return auth.substring(7).trim();
    }

    private static int userId(Map<String, Object> user) {
        return ((Number) user.get("userId")).intValue();
    }

    private static JsonObject body(HttpServletRequest req) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = req.getReader()) {
            char[] buf = new char[4096];
            int n;
            while ((n = reader.read(buf)) != -1) {
                sb.append(buf, 0, n);
                if (sb.length() > MAX_BODY_CHARS) {
                    throw new ServiceException(413, "Request body is too large.");
                }
            }
        }
        if (sb.toString().trim().isEmpty()) return new JsonObject();
        try {
            JsonElement el = JsonParser.parseString(sb.toString());
            return el.isJsonObject() ? el.getAsJsonObject() : new JsonObject();
        } catch (JsonParseException e) {
            throw ServiceException.bad("Invalid JSON body.");
        }
    }

    /** Like typeof x === 'string' ? x : null. */
    private static String str(JsonObject o, String key) {
        JsonElement e = o.get(key);
        if (e == null || !e.isJsonPrimitive() || !e.getAsJsonPrimitive().isString()) return null;
        return e.getAsString();
    }

    /** Like String(x ?? fallback). */
    private static String stringOr(JsonObject o, String key, String fallback) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) return fallback;
        return e.isJsonPrimitive() ? e.getAsString() : fallback;
    }

    private static String trimmed(String s) {
        return s == null ? "" : s.trim();
    }

    /** Like JavaScript Number(x): missing becomes NaN, null becomes 0, numeric strings are parsed. */
    static double number(JsonObject o, String key) {
        JsonElement e = o.get(key);
        if (e == null) return Double.NaN;
        if (e.isJsonNull()) return 0;
        if (!e.isJsonPrimitive()) return Double.NaN;
        JsonPrimitive p = e.getAsJsonPrimitive();
        if (p.isNumber()) return p.getAsDouble();
        if (p.isBoolean()) return p.getAsBoolean() ? 1 : 0;
        String s = p.getAsString().trim();
        if (s.isEmpty()) return 0;
        try {
            return Double.parseDouble(s);
        } catch (NumberFormatException ex) {
            return Double.NaN;
        }
    }

    /** Like JavaScript truthiness: null, false, 0, NaN and empty strings are falsy. */
    static boolean truthy(JsonObject o, String key) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) return false;
        if (!e.isJsonPrimitive()) return true;
        JsonPrimitive p = e.getAsJsonPrimitive();
        if (p.isBoolean()) return p.getAsBoolean();
        if (p.isNumber()) {
            double d = p.getAsDouble();
            return d != 0 && !Double.isNaN(d);
        }
        return !p.getAsString().isEmpty();
    }

    private static double parseNumber(String text) {
        try {
            return Double.parseDouble(text);
        } catch (NumberFormatException e) {
            return Double.NaN;
        }
    }

    private static Map<String, Object> error(String message) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("error", message == null ? "Request failed." : message);
        return m;
    }

    /** A status code plus the JSON body to send. */
    static final class Reply {
        final int status;
        final Object body;

        private Reply(int status, Object body) {
            this.status = status;
            this.body = body;
        }

        static Reply ok(Object body) {
            return new Reply(200, body);
        }

        static Reply created(Object body) {
            return new Reply(201, body);
        }
    }
}
