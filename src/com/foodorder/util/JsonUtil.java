package com.foodorder.util;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Lightweight zero-dependency JSON parser (flat objects) & JSON string escaper.
 * Keeps the project free of Gson/Jackson JAR dependencies.
 */
public final class JsonUtil {

    private JsonUtil() {
        // Utility class
    }

    /** Escapes a string safely for JSON output. */
    public static String escape(String value) {
        if (value == null) return "";
        StringBuilder sb = new StringBuilder(value.length() + 16);
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"'  -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\b' -> sb.append("\\b");
                case '\f' -> sb.append("\\f");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (c < 0x20) {
                        sb.append(String.format("\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
                }
            }
        }
        return sb.toString();
    }

    public static String quote(String value) {
        return value == null ? "null" : "\"" + escape(value) + "\"";
    }

    /**
     * Parses a flat JSON object string (e.g. {"name":"Aarav","email":"a@b.com"})
     * into a Map<String, String>. Handles escaped characters, numbers, booleans, and null.
     */
    public static Map<String, String> parseObject(String json) {
        Map<String, String> map = new LinkedHashMap<>();
        if (json == null) return map;

        String s = json.trim();
        if (s.isEmpty() || s.charAt(0) != '{' || s.charAt(s.length() - 1) != '}') {
            return map;
        }

        int i = 1;
        int n = s.length() - 1;

        while (i < n) {
            i = skipWhitespace(s, i, n);
            if (i >= n) break;
            if (s.charAt(i) == ',') {
                i++;
                continue;
            }
            if (s.charAt(i) != '"') break;

            int[] nextPos = new int[1];
            String key = readJsonString(s, i, n, nextPos);
            i = skipWhitespace(s, nextPos[0], n);
            if (i >= n || s.charAt(i) != ':') break;
            i = skipWhitespace(s, i + 1, n);
            if (i >= n) break;

            String value;
            if (s.charAt(i) == '"') {
                value = readJsonString(s, i, n, nextPos);
                i = nextPos[0];
            } else {
                int start = i;
                while (i < n && s.charAt(i) != ',' && s.charAt(i) != '}') {
                    i++;
                }
                String token = s.substring(start, i).trim();
                value = "null".equals(token) ? null : token;
            }
            map.put(key, value);
        }

        return map;
    }

    private static int skipWhitespace(String s, int i, int n) {
        while (i < n && Character.isWhitespace(s.charAt(i))) {
            i++;
        }
        return i;
    }

    private static String readJsonString(String s, int start, int limit, int[] outNextPos) {
        StringBuilder sb = new StringBuilder();
        int i = start + 1; // skip opening quote
        while (i < limit) {
            char c = s.charAt(i);
            if (c == '\\' && i + 1 < limit) {
                char next = s.charAt(i + 1);
                switch (next) {
                    case '"'  -> sb.append('"');
                    case '\\' -> sb.append('\\');
                    case '/'  -> sb.append('/');
                    case 'b'  -> sb.append('\b');
                    case 'f'  -> sb.append('\f');
                    case 'n'  -> sb.append('\n');
                    case 'r'  -> sb.append('\r');
                    case 't'  -> sb.append('\t');
                    case 'u'  -> {
                        if (i + 5 < limit) {
                            String hex = s.substring(i + 2, i + 6);
                            try {
                                sb.append((char) Integer.parseInt(hex, 16));
                                i += 4;
                            } catch (NumberFormatException ignored) {
                                sb.append("\\u").append(hex);
                                i += 4;
                            }
                        }
                    }
                    default -> sb.append(next);
                }
                i += 2;
            } else if (c == '"') {
                outNextPos[0] = i + 1;
                return sb.toString();
            } else {
                sb.append(c);
                i++;
            }
        }
        outNextPos[0] = limit;
        return sb.toString();
    }
}
