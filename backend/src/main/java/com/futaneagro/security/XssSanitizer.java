package com.futaneagro.security;

import java.util.regex.Pattern;

/**
 * Enterprise XSS Sanitization Engine.
 * 
 * Protects against Stored, Reflected, and DOM-based Cross-Site Scripting (XSS)
 * by neutralizing malicious HTML, script tags, javascript: pseudo-protocols,
 * and dangerous event attributes (onerror, onload, onclick, etc.).
 */
public final class XssSanitizer {

    private static final Pattern[] XSS_PATTERNS = new Pattern[] {
        // Script fragments: <script>...</script>
        Pattern.compile("<script>(.*?)</script>", Pattern.CASE_INSENSITIVE),
        Pattern.compile("src[\r\n]*=[\r\n]*\\\'(.*?)\\\'", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL),
        Pattern.compile("src[\r\n]*=[\r\n]*\\\"(.*?)\\\"", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL),
        Pattern.compile("</script>", Pattern.CASE_INSENSITIVE),
        Pattern.compile("<script(.*?)>", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL),
        // eval(...)
        Pattern.compile("eval\\((.*?)\\)", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL),
        // expression(...)
        Pattern.compile("expression\\((.*?)\\)", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL),
        // javascript:...
        Pattern.compile("javascript:", Pattern.CASE_INSENSITIVE),
        // vbscript:...
        Pattern.compile("vbscript:", Pattern.CASE_INSENSITIVE),
        // onload=, onerror=, onclick=, ontoggle=, onfocusin=, etc.
        Pattern.compile("\\bon[a-z]{2,20}\\s*=", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL),
        // data:text/html pseudo-protocol
        Pattern.compile("data:\\s*text/html", Pattern.CASE_INSENSITIVE),
        // svg / iframe / object / embed tags
        Pattern.compile("<svg(.*?)>", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL),
        Pattern.compile("</svg>", Pattern.CASE_INSENSITIVE),
        Pattern.compile("<iframe(.*?)>", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL),
        Pattern.compile("</iframe>", Pattern.CASE_INSENSITIVE),
        Pattern.compile("<object(.*?)>", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL),
        Pattern.compile("</object>", Pattern.CASE_INSENSITIVE),
        Pattern.compile("<embed(.*?)>", Pattern.CASE_INSENSITIVE | Pattern.MULTILINE | Pattern.DOTALL)
    };

    private XssSanitizer() {}

    /**
     * Strips potentially malicious executable script elements from a string.
     */
    public static String sanitize(String value) {
        if (value == null || value.isEmpty()) {
            return value;
        }

        String clean = value;
        for (Pattern pattern : XSS_PATTERNS) {
            clean = pattern.matcher(clean).replaceAll("");
        }

        return clean;
    }
}
