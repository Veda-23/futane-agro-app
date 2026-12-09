package com.futaneagro.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.validation.ConstraintViolationException;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Centralized exception handler returning a consistent, localized, non-leaking
 * error payload {@code { code, message, correlationId }} while logging full details server-side.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private String resolveCorrelationId() {
        String corr = MDC.get("correlationId");
        return (corr != null && !corr.isBlank()) ? corr : UUID.randomUUID().toString();
    }

    private String resolveLang(HttpServletRequest request) {
        if (request == null) return "en";
        String lang = request.getHeader("Accept-Language");
        if (lang == null) return "en";
        String lower = lang.toLowerCase(Locale.ROOT);
        if (lower.startsWith("mr")) return "mr";
        if (lower.startsWith("hi")) return "hi";
        return "en";
    }

    private String localizedGenericError(String lang, String correlationId) {
        if ("mr".equals(lang)) {
            return "काहीतरी चुकले आहे. संदर्भ क्रमांक: " + correlationId + ". कृपया 'Report a problem' दाबा.";
        }
        if ("hi".equals(lang)) {
            return "कुछ गलत हो गया। संदर्भ: " + correlationId + "। कृपया 'Report a problem' दबाएँ।";
        }
        return "Something went wrong. Reference: " + correlationId + ". Please press Report a problem.";
    }

    private String localizedConstraintError(String lang, String correlationId) {
        if ("mr".equals(lang)) {
            return "माहितीची तपासणी अयशस्वी झाली. कृपया तपशील तपासा. संदर्भ: " + correlationId;
        }
        if ("hi".equals(lang)) {
            return "डेटा जांच विफल रही। कृपया विवरण जांचें। संदर्भ: " + correlationId;
        }
        return "The request violates a data integrity constraint. Please check your input. Reference: " + correlationId;
    }

    private Map<String, Object> buildError(HttpStatus status, String code, String error, String message, String correlationId) {
        Map<String, Object> body = new HashMap<>();
        body.put("timestamp", LocalDateTime.now().toString());
        body.put("status", status.value());
        body.put("code", code);
        body.put("error", error);
        body.put("message", message);
        body.put("correlationId", correlationId);
        body.put("traceId", correlationId);
        return body;
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleResponseStatus(ResponseStatusException ex) {
        String correlationId = resolveCorrelationId();
        String safeMessage = ex.getReason() != null ? ex.getReason() : ex.getStatus().getReasonPhrase();
        String code = "HTTP_" + ex.getStatus().value();
        return ResponseEntity.status(ex.getStatus())
                .body(buildError(ex.getStatus(), code, ex.getStatus().getReasonPhrase(), safeMessage, correlationId));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        String correlationId = resolveCorrelationId();
        String errors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .collect(Collectors.joining("; "));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(buildError(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Validation Failed", errors, correlationId));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<Map<String, Object>> handleConstraint(ConstraintViolationException ex, HttpServletRequest request) {
        String correlationId = resolveCorrelationId();
        log.warn("CONSTRAINT_VIOLATION correlationId={} message={}", correlationId, ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(buildError(HttpStatus.BAD_REQUEST, "CONSTRAINT_VIOLATION", "Constraint Violation",
                        localizedConstraintError(resolveLang(request), correlationId), correlationId));
    }

    private boolean isStreamingOrCommitted(HttpServletRequest request, HttpServletResponse response) {
        if (response != null && response.isCommitted()) return true;
        String ct = response != null ? response.getContentType() : null;
        if (ct != null && ct.toLowerCase(Locale.ROOT).contains("text/event-stream")) return true;
        String uri = request != null ? request.getRequestURI() : "";
        return uri.startsWith("/ws-erp");
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, Object>> handleRuntime(RuntimeException ex, HttpServletRequest request, HttpServletResponse response) {
        String correlationId = resolveCorrelationId();
        if (isStreamingOrCommitted(request, response)) {
            log.debug("STREAM_ABORT correlationId={} uri={} msg={}", correlationId, request != null ? request.getRequestURI() : "", ex.getMessage());
            return null;
        }
        log.error("RUNTIME_ERROR correlationId={}", correlationId, ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(buildError(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Internal Server Error",
                        localizedGenericError(resolveLang(request), correlationId), correlationId));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGeneral(Exception ex, HttpServletRequest request, HttpServletResponse response) {
        String correlationId = resolveCorrelationId();
        if (isStreamingOrCommitted(request, response)) {
            log.debug("STREAM_ABORT correlationId={} uri={} msg={}", correlationId, request != null ? request.getRequestURI() : "", ex.getMessage());
            return null;
        }
        log.error("UNEXPECTED_ERROR correlationId={}", correlationId, ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(buildError(HttpStatus.INTERNAL_SERVER_ERROR, "UNEXPECTED_ERROR", "Unexpected Error",
                        localizedGenericError(resolveLang(request), correlationId), correlationId));
    }
}
