package com.foodorder.util;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Helper utility to read JSON or form-encoded request payloads and send
 * standardized JSON HTTP responses.
 */
public final class ResponseUtil {

    private ResponseUtil() {
        // Utility class
    }

    /**
     * Reads request parameters seamlessly from either JSON body or
     * standard application/x-www-form-urlencoded POST data.
     */
    public static Map<String, String> readRequestFields(HttpServletRequest request) throws IOException {
        String contentType = request.getContentType();
        if (contentType != null && contentType.toLowerCase().contains("application/json")) {
            StringBuilder body = new StringBuilder();
            try (BufferedReader reader = request.getReader()) {
                String line;
                while ((line = reader.readLine()) != null) {
                    body.append(line);
                }
            }
            return JsonUtil.parseObject(body.toString());
        }

        Map<String, String> fields = new LinkedHashMap<>();
        request.getParameterMap().forEach((k, v) -> {
            if (v != null && v.length > 0) {
                fields.put(k, v[0]);
            }
        });
        return fields;
    }

    public static void sendJson(HttpServletResponse response, int status, String jsonBody) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json; charset=UTF-8");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write(jsonBody);
    }

    public static void sendSuccess(HttpServletResponse response, int status, String message) throws IOException {
        sendJson(
            response,
            status,
            "{\"success\":true,\"message\":" + JsonUtil.quote(message) + "}"
        );
    }

    public static void sendSuccessWithData(HttpServletResponse response, int status, String message, String dataFieldName, String rawJsonValue) throws IOException {
        sendJson(
            response,
            status,
            "{\"success\":true,\"message\":" + JsonUtil.quote(message)
                + "," + JsonUtil.quote(dataFieldName) + ":" + rawJsonValue + "}"
        );
    }

    public static void sendError(HttpServletResponse response, int status, String message) throws IOException {
        sendJson(
            response,
            status,
            "{\"success\":false,\"message\":" + JsonUtil.quote(message) + "}"
        );
    }

    public static void sendValidationErrors(HttpServletResponse response, Map<String, String> errors) throws IOException {
        StringBuilder errJson = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<String, String> entry : errors.entrySet()) {
            if (!first) errJson.append(',');
            first = false;
            errJson.append(JsonUtil.quote(entry.getKey())).append(':').append(JsonUtil.quote(entry.getValue()));
        }
        errJson.append('}');

        String firstMessage = errors.values().stream().findFirst().orElse("Please correct the highlighted fields.");
        sendJson(
            response,
            HttpServletResponse.SC_BAD_REQUEST,
            "{\"success\":false,\"message\":" + JsonUtil.quote(firstMessage) + ",\"errors\":" + errJson + "}"
        );
    }
}
