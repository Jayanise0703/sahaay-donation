package com.sahaay.web;

import javax.servlet.Filter;
import javax.servlet.FilterChain;
import javax.servlet.FilterConfig;
import javax.servlet.ServletException;
import javax.servlet.ServletRequest;
import javax.servlet.ServletResponse;
import javax.servlet.annotation.WebFilter;
import javax.servlet.http.HttpServletRequest;
import java.io.IOException;

/**
 * Lets the React single-page app handle its own routes (/campaigns, /admin, ...):
 * any request without a file extension that is not under /api is served index.html.
 */
@WebFilter(urlPatterns = "/*")
public class SpaFallbackFilter implements Filter {

    @Override
    public void init(FilterConfig filterConfig) {
        // nothing to initialise
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        String path = req.getRequestURI().substring(req.getContextPath().length());
        boolean api = path.equals("/api") || path.startsWith("/api/");
        boolean hasExtension = path.substring(path.lastIndexOf('/') + 1).contains(".");
        if (api || hasExtension) {
            chain.doFilter(request, response);
        } else {
            req.getRequestDispatcher("/index.html").forward(request, response);
        }
    }

    @Override
    public void destroy() {
        // nothing to release
    }
}
