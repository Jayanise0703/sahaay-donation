package com.sahaay.service;

/** A business-rule failure that should be shown to the user with an HTTP status code. */
public class ServiceException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    private final int status;

    public ServiceException(int status, String message) {
        super(message);
        this.status = status;
    }

    public int getStatus() {
        return status;
    }

    public static ServiceException bad(String message) {
        return new ServiceException(400, message);
    }

    public static ServiceException notFound(String message) {
        return new ServiceException(404, message);
    }
}
