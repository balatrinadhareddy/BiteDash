package com.foodorder.controller.auth;

import com.foodorder.config.AppConfig;
import com.foodorder.model.User;
import com.foodorder.util.ResponseUtil;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;

/**
 * Returns the currently authenticated user from HttpSession:
 *   GET /api/auth/me
 */
@WebServlet("/api/auth/me")
public class SessionServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute(AppConfig.SESSION_USER_OBJ) == null) {
            ResponseUtil.sendJson(
                response,
                HttpServletResponse.SC_OK,
                "{\"success\":true,\"authenticated\":false,\"user\":null}"
            );
            return;
        }

        User user = (User) session.getAttribute(AppConfig.SESSION_USER_OBJ);
        ResponseUtil.sendJson(
            response,
            HttpServletResponse.SC_OK,
            "{\"success\":true,\"authenticated\":true,\"user\":" + user.toJson() + "}"
        );
    }
}
