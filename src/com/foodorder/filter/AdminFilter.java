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
 * Restricts /admin/* pages and /api/admin/* endpoints strictly to
 * authenticated users with the ADMIN role.
 */
public class AdminFilter implements Filter {

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest request = (HttpServletRequest) req;
        HttpServletResponse response = (HttpServletResponse) res;

        HttpSession session = request.getSession(false);
        Object userId = session != null ? session.getAttribute(AppConfig.SESSION_USER_ID) : null;
        String role = session != null ? String.valueOf(session.getAttribute(AppConfig.SESSION_USER_ROLE)) : "";

        if (userId != null && AppConfig.ROLE_ADMIN.equalsIgnoreCase(role)) {
            response.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
            chain.doFilter(req, res);
            return;
        }

        String contextPath = request.getContextPath();
        String uri = request.getRequestURI();
        String pathWithinApp = uri.startsWith(contextPath) ? uri.substring(contextPath.length()) : uri;

        if (pathWithinApp.startsWith("/api/")) {
            int code = userId == null ? HttpServletResponse.SC_UNAUTHORIZED : HttpServletResponse.SC_FORBIDDEN;
            String msg = userId == null
                ? "Please log in as an administrator."
                : "Access denied. Administrator privileges required.";
            ResponseUtil.sendError(response, code, msg);
            return;
        }

        String redirectUrl = userId == null
            ? contextPath + "/login.html?auth=required&next="
                + URLEncoder.encode("admin/dashboard.html", StandardCharsets.UTF_8)
            : contextPath + "/index.html?error=forbidden";
        response.sendRedirect(redirectUrl);
    }
}
