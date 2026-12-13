package com.sahaay.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;

import javax.sql.DataSource;

/**
 * Database access: HikariCP connection pool plus small JDBC helpers.
 * Rows are returned as maps with camelCase keys (snake_case columns are converted),
 * so they serialize straight to the JSON shape the UI expects.
 * All DATETIME values are stored and read as UTC.
 */
public final class Db {
    /** Same shape as JavaScript's Date.toISOString(), e.g. 2026-12-13T10:15:30.123Z. */
    public static final DateTimeFormatter ISO_UTC = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");

    private static volatile DataSource dataSource;

    private Db() {}

    private static DataSource ds() {
        if (dataSource == null) {
            synchronized (Db.class) {
                if (dataSource == null) {
                    dataSource = createDataSource();
                }
            }
        }
        return dataSource;
    }

    private static DataSource createDataSource() {
        Properties p = new Properties();
        try (InputStream in = Db.class.getClassLoader().getResourceAsStream("db.properties")) {
            if (in != null) {
                p.load(in);
            }
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read db.properties", e);
        }
        HikariConfig cfg = new HikariConfig();
        cfg.setJdbcUrl(env("NGO_DB_URL", p.getProperty("jdbc.url",
                "jdbc:mysql://localhost:3306/ngo_db?useSSL=false&allowPublicKeyRetrieval=true"
                        + "&serverTimezone=UTC&characterEncoding=UTF-8")));
        cfg.setUsername(env("NGO_DB_USER", p.getProperty("jdbc.username", "root")));
        cfg.setPassword(env("NGO_DB_PASSWORD", p.getProperty("jdbc.password", "")));
        cfg.setMaximumPoolSize(10);
        cfg.setPoolName("sahaay-pool");
        return new HikariDataSource(cfg);
    }

    private static String env(String name, String fallback) {
        String v = System.getenv(name);
        return (v == null || v.isEmpty()) ? fallback : v;
    }

    public static Connection connection() throws SQLException {
        return ds().getConnection();
    }

    /** Runs work inside one transaction: commits on success, rolls back on any failure. */
    public interface Work<T> {
        T run(Connection c) throws SQLException;
    }

    public static <T> T tx(Work<T> work) {
        try (Connection c = connection()) {
            boolean auto = c.getAutoCommit();
            c.setAutoCommit(false);
            try {
                T result = work.run(c);
                c.commit();
                return result;
            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            } finally {
                c.setAutoCommit(auto);
            }
        } catch (SQLException e) {
            throw new DataAccessException("Database transaction failed", e);
        }
    }

    public static List<Map<String, Object>> query(String sql, Object... params) {
        try (Connection c = connection()) {
            return query(c, sql, params);
        } catch (SQLException e) {
            throw new DataAccessException("Query failed: " + sql, e);
        }
    }

    public static List<Map<String, Object>> query(Connection c, String sql, Object... params) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            bind(ps, params);
            try (ResultSet rs = ps.executeQuery()) {
                return readRows(rs);
            }
        }
    }

    public static Map<String, Object> one(String sql, Object... params) {
        List<Map<String, Object>> rows = query(sql, params);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public static Map<String, Object> one(Connection c, String sql, Object... params) throws SQLException {
        List<Map<String, Object>> rows = query(c, sql, params);
        return rows.isEmpty() ? null : rows.get(0);
    }

    /** Executes an INSERT/UPDATE/DELETE and returns the number of affected rows. */
    public static int update(Connection c, String sql, Object... params) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            bind(ps, params);
            return ps.executeUpdate();
        }
    }

    /** Executes an INSERT and returns the generated primary key. */
    public static long insert(Connection c, String sql, Object... params) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            bind(ps, params);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                return keys.next() ? keys.getLong(1) : -1L;
            }
        }
    }

    private static void bind(PreparedStatement ps, Object... params) throws SQLException {
        for (int i = 0; i < params.length; i++) {
            Object v = params[i];
            if (v instanceof Instant) {
                v = LocalDateTime.ofInstant((Instant) v, ZoneOffset.UTC);
            }
            ps.setObject(i + 1, v);
        }
    }

    private static List<Map<String, Object>> readRows(ResultSet rs) throws SQLException {
        ResultSetMetaData md = rs.getMetaData();
        int cols = md.getColumnCount();
        String[] keys = new String[cols];
        int[] types = new int[cols];
        for (int i = 1; i <= cols; i++) {
            keys[i - 1] = camel(md.getColumnLabel(i));
            types[i - 1] = md.getColumnType(i);
        }
        List<Map<String, Object>> out = new ArrayList<>();
        while (rs.next()) {
            Map<String, Object> row = new LinkedHashMap<>();
            for (int i = 1; i <= cols; i++) {
                row.put(keys[i - 1], readValue(rs, i, types[i - 1]));
            }
            out.add(row);
        }
        return out;
    }

    private static Object readValue(ResultSet rs, int col, int sqlType) throws SQLException {
        switch (sqlType) {
            case Types.TIMESTAMP: {
                LocalDateTime ldt = rs.getObject(col, LocalDateTime.class);
                return ldt == null ? null : ISO_UTC.format(ldt);
            }
            case Types.DATE: {
                LocalDate d = rs.getObject(col, LocalDate.class);
                return d == null ? null : d.toString();
            }
            case Types.DECIMAL:
            case Types.NUMERIC: {
                BigDecimal b = rs.getBigDecimal(col);
                return b == null ? null : b.doubleValue();
            }
            case Types.BIT:
            case Types.BOOLEAN: {
                Object raw = rs.getObject(col);
                return raw == null ? null : rs.getBoolean(col);
            }
            default:
                return rs.getObject(col);
        }
    }

    private static String camel(String column) {
        StringBuilder sb = new StringBuilder();
        boolean upper = false;
        for (char ch : column.toCharArray()) {
            if (ch == '_') {
                upper = true;
            } else {
                sb.append(upper ? Character.toUpperCase(ch) : ch);
                upper = false;
            }
        }
        return sb.toString();
    }
}
