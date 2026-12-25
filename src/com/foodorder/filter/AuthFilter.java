package com.foodorder.filter;

import com.foodorder.config.AppConfig;
import com.foodorder.util.ResponseUtil;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Blocks unauthenticated users from accessing protected customer pages
 * (cart.html, checkout.html, orders.html, profile.html) and protected APIs.
 *
 * - API requests receive HTTP 401 JSON.
 * - Page requests redirect to login.html?next=<requestedPage>.
 */
public class AuthFilter implements Filter {

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest request = (HttpServletRequest) req;
        HttpServletResponse response = (HttpServletResponse) res;

        HttpSession session = request.getSession(false);
        boolean authenticated = session != null && session.getAttribute(AppConfig.SESSION_USER_ID) != null;

        if (authenticated) {
            // Prevent browser back-button caching of private pages after logout
            response.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
            response.setHeader("Pragma", "no-cache");
            response.setDateHeader("Expires", 0);
            chain.doFilter(req, res);
            return;
        }

        String contextPath = request.getContextPath();
        String uri = request.getRequestURI();
        String pathWithinApp = uri.startsWith(contextPath) ? uri.substring(contextPath.length()) : uri;

        if (pathWithinApp.startsWith("/api/")) {
            ResponseUtil.sendError(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "Authentication required. Please log in to continue."
            );
            return;
        }

        String nextTarget = pathWithinApp.startsWith("/") ? pathWithinApp.substring(1) : pathWithinApp;
        String query = request.getQueryString();
        if (query != null && !query.isEmpty()) {
            nextTarget += "?" + query;
        }

        String redirectUrl = contextPath + "/login.html?auth=required&next="
            + URLEncoder.encode(nextTarget, StandardCharsets.UTF_8);
        response.sendRedirect(redirectUrl);
    }
}
