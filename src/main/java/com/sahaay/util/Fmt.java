package com.sahaay.util;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

/** Numeric and date helpers that behave like the original JavaScript code. */
public final class Fmt {
    private Fmt() {}

    /** Converts a DB or JSON value to a double; null or missing becomes 0. */
    public static double dbl(Object o) {
        if (o == null) return 0;
        if (o instanceof Number) return ((Number) o).doubleValue();
        try {
            return Double.parseDouble(o.toString().trim());
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    /** Formats a number the way JavaScript's String(n) does (no trailing ".0"). */
    public static String num(double v) {
        if (v == Math.rint(v) && Math.abs(v) < 1e15) {
            return String.valueOf((long) v);
        }
        return BigDecimal.valueOf(v).stripTrailingZeros().toPlainString();
    }

    /** part/whole as a percentage with one decimal, capped at 100 (campaign and requirement progress). */
    public static double pct1(double part, double whole) {
        if (whole <= 0) return 0;
        return Math.min(100, Math.round(part / whole * 1000.0) / 10.0);
    }

    /** Rounded whole percentage, capped at 100 (donation trail progress). */
    public static int pctWhole(double part, double whole) {
        if (whole <= 0) return 0;
        return (int) Math.min(100, Math.round(part / whole * 100.0));
    }

    public static String str(Map<String, Object> row, String key) {
        Object v = row.get(key);
        return v == null ? null : v.toString();
    }

    public static Instant instant(String iso) {
        return iso == null ? null : Instant.parse(iso);
    }

    public static String blankToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
