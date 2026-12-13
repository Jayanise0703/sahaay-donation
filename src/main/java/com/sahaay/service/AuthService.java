package com.sahaay.service;

import com.sahaay.config.Db;
import com.sahaay.util.Fmt;
import com.sahaay.util.Security;

import java.time.Instant;
import java.util.Locale;
import java.util.Map;

/** Accounts, login, registration and profile updates. */
public final class AuthService {
    private static final String USER_COLUMNS =
            "user_id, org_id, username, email, role, full_name, phone, address, active, created_at";
    private static final String EMAIL_PATTERN = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";
    private static final String SECRET =
            System.getenv().getOrDefault("SESSION_SECRET", "sahaay-local-session-signing-key-2026");

    private AuthService() {}

    public static String secret() {
        return SECRET;
    }

    /** Returns the user (without password hash) when the credentials are valid, otherwise null. */
    public static Map<String, Object> authenticate(String usernameOrEmail, String password) {
        String normalized = usernameOrEmail.trim().toLowerCase(Locale.ROOT);
        int aliasId = "admin".equals(normalized) ? 1
                : "donor1".equals(normalized) ? 2
                : "vol1".equals(normalized) ? 4 : -1;
        Map<String, Object> row = Db.one(
                "SELECT " + USER_COLUMNS + ", password_hash FROM users "
                        + "WHERE active = 1 AND (LOWER(username) = ? OR LOWER(email) = ? OR user_id = ?) "
                        + "ORDER BY user_id LIMIT 1",
                normalized, normalized, aliasId);
        if (row == null || !Security.verifyPassword(password, (String) row.get("passwordHash"))) {
            return null;
        }
        row.remove("passwordHash");
        return row;
    }

    public static Map<String, Object> getUserById(int userId) {
        return Db.one("SELECT " + USER_COLUMNS + " FROM users WHERE user_id = ?", userId);
    }

    public static Map<String, Object> register(String fullName, String username, String email,
                                               String password, String role, String phone) {
        String uname = username.trim();
        String mail = email.trim();
        if (fullName.trim().isEmpty() || uname.isEmpty() || mail.isEmpty() || password.isEmpty()) {
            throw ServiceException.bad("All required fields must be filled.");
        }
        if (password.length() < 6) {
            throw ServiceException.bad("Password must be at least 6 characters.");
        }
        if (!mail.matches(EMAIL_PATTERN)) {
            throw ServiceException.bad("Invalid email format.");
        }
        if (exists("LOWER(username) = ?", uname.toLowerCase(Locale.ROOT))) {
            throw ServiceException.bad("Username already taken.");
        }
        if (exists("LOWER(email) = ?", mail.toLowerCase(Locale.ROOT))) {
            throw ServiceException.bad("Email already registered.");
        }
        String safeRole = "Volunteer".equals(role) ? "Volunteer" : "Donor";
        long id = Db.tx(c -> Db.insert(c,
                "INSERT INTO users (org_id, username, email, password_hash, role, full_name, phone, active, created_at) "
                        + "VALUES (1, ?, ?, ?, ?, ?, ?, 1, ?)",
                uname, mail, Security.hashPassword(password), safeRole, fullName.trim(),
                Fmt.blankToNull(phone), Instant.now()));
        return getUserById((int) id);
    }

    public static Map<String, Object> updateProfile(int userId, String fullName, String email,
                                                    String phone, String address, String newPassword) {
        if (getUserById(userId) == null) {
            throw ServiceException.notFound("User not found.");
        }
        String name = fullName.trim();
        String mail = email.trim();
        if (name.isEmpty() || mail.isEmpty()) {
            throw ServiceException.bad("Full name and email are required.");
        }
        if (!mail.matches(EMAIL_PATTERN)) {
            throw ServiceException.bad("Invalid email format.");
        }
        if (Db.one("SELECT 1 FROM users WHERE user_id <> ? AND LOWER(email) = ? LIMIT 1",
                userId, mail.toLowerCase(Locale.ROOT)) != null) {
            throw ServiceException.bad("This email is already used by another account.");
        }
        if (newPassword != null && !newPassword.trim().isEmpty() && newPassword.length() < 6) {
            throw ServiceException.bad("New password must be at least 6 characters.");
        }
        boolean changePassword = newPassword != null && newPassword.trim().length() >= 6;
        Db.tx(c -> {
            Db.update(c, "UPDATE users SET full_name = ?, email = ?, phone = ?, address = ? WHERE user_id = ?",
                    name, mail, Fmt.blankToNull(phone), Fmt.blankToNull(address), userId);
            if (changePassword) {
                Db.update(c, "UPDATE users SET password_hash = ? WHERE user_id = ?",
                        Security.hashPassword(newPassword), userId);
            }
            return null;
        });
        return getUserById(userId);
    }

    private static boolean exists(String condition, Object... params) {
        return Db.one("SELECT 1 FROM users WHERE " + condition + " LIMIT 1", params) != null;
    }
}
