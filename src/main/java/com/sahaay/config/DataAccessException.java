package com.sahaay.config;

/** Wraps a JDBC failure so service code does not need to handle SQLException everywhere. */
public class DataAccessException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public DataAccessException(String message, Throwable cause) {
        super(message, cause);
    }
}
