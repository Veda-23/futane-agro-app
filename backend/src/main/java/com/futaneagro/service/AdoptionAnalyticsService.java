package com.futaneagro.service;

import com.futaneagro.entity.AdoptionEvent;
import com.futaneagro.repository.AdoptionEventRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.Collectors;

@Service
public class AdoptionAnalyticsService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final Set<String> ALLOWED_EVENTS = Set.of(
            "screen_opened", "form_submitted", "form_validation_failed",
            "error_shown", "report_generated", "export_clicked"
    );
    private static final List<String> ALL_ERP_SCREENS = List.of(
            "dashboard", "production", "monthly-production", "parties", "sales",
            "payments", "raw-materials", "vendors", "inventory", "employees",
            "salaries", "transports", "drivers", "machines", "dispatch",
            "expenses", "bank", "invoices", "billinghub", "reports", "analytics"
    );

    private final AtomicBoolean enabled = new AtomicBoolean(true);
    private final AdoptionEventRepository repository;
    private final JdbcTemplate jdbcTemplate;

    public AdoptionAnalyticsService(AdoptionEventRepository repository, JdbcTemplate jdbcTemplate) {
        this.repository = repository;
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean isEnabled() {
        return enabled.get();
    }

    public void setEnabled(boolean value) {
        enabled.set(value);
    }

    @Transactional
    public AdoptionEvent recordEvent(String eventType,
                                     String userRole,
                                     String screenName,
                                     String fieldName,
                                     Integer durationMs,
                                     Boolean success,
                                     String appVersion) {
        if (!enabled.get()) return null;
        String cleanType = (eventType == null ? "" : eventType.trim().toLowerCase(Locale.ROOT));
        if (!ALLOWED_EVENTS.contains(cleanType)) {
            cleanType = "screen_opened";
        }
        AdoptionEvent ev = new AdoptionEvent();
        ev.setEventType(cleanType);
        ev.setUserRole(trimMax(userRole != null ? userRole : "USER", 40));
        ev.setScreenName(trimMax(screenName != null ? screenName : "dashboard", 80));
        ev.setFieldName(fieldName != null && !fieldName.isBlank() ? trimMax(fieldName, 80) : null);
        ev.setDurationMs(durationMs != null && durationMs >= 0 ? Math.min(durationMs, 120000) : null);
        ev.setSuccess(success != null ? success : Boolean.TRUE);
        ev.setAppVersion(trimMax(appVersion != null ? appVersion : "6.1.0", 64));
        return repository.save(ev);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSummary(int days) {
        LocalDate today = LocalDate.now(IST);
        LocalDate since = today.minusDays(Math.max(1, days) - 1L);
        List<AdoptionEvent> events = repository.findByEventDateGreaterThanEqualOrderByCreatedAtDesc(since);

        Map<String, Long> eventsByRoleToday = events.stream()
                .filter(e -> today.equals(e.getEventDate()))
                .collect(Collectors.groupingBy(AdoptionEvent::getUserRole, Collectors.counting()));

        Map<String, Long> eventsByRoleWeek = events.stream()
                .collect(Collectors.groupingBy(AdoptionEvent::getUserRole, Collectors.counting()));

        List<Map<String, Object>> tasksByScreen = events.stream()
                .filter(e -> "form_submitted".equals(e.getEventType()) && Boolean.TRUE.equals(e.getSuccess()))
                .collect(Collectors.groupingBy(AdoptionEvent::getScreenName, Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .map(e -> Map.<String, Object>of("screen", e.getKey(), "count", e.getValue()))
                .collect(Collectors.toList());

        List<Map<String, Object>> validationFailures = events.stream()
                .filter(e -> "form_validation_failed".equals(e.getEventType()))
                .collect(Collectors.groupingBy(e -> e.getScreenName() + "." + (e.getFieldName() != null ? e.getFieldName() : "form"), Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(10)
                .map(e -> Map.<String, Object>of("field", e.getKey(), "count", e.getValue()))
                .collect(Collectors.toList());

        List<Map<String, Object>> slowestScreens = events.stream()
                .filter(e -> e.getDurationMs() != null && e.getDurationMs() > 0)
                .collect(Collectors.groupingBy(AdoptionEvent::getScreenName, Collectors.averagingInt(AdoptionEvent::getDurationMs)))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
                .limit(10)
                .map(e -> Map.<String, Object>of("screen", e.getKey(), "avgDurationMs", Math.round(e.getValue())))
                .collect(Collectors.toList());

        List<Map<String, Object>> errorsByScreen = events.stream()
                .filter(e -> "error_shown".equals(e.getEventType()))
                .collect(Collectors.groupingBy(AdoptionEvent::getScreenName, Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .map(e -> Map.<String, Object>of("screen", e.getKey(), "count", e.getValue()))
                .collect(Collectors.toList());

        Set<String> usedScreens = events.stream().map(AdoptionEvent::getScreenName).collect(Collectors.toSet());
        List<String> unusedFeatures = ALL_ERP_SCREENS.stream()
                .filter(s -> !usedScreens.contains(s))
                .collect(Collectors.toList());

        Map<String, Integer> dailyModuleCounts = new LinkedHashMap<>();
        dailyModuleCounts.put("sales", safeCount("SELECT COUNT(*) FROM t_sal_sales WHERE date = CURRENT_DATE"));
        dailyModuleCounts.put("invoices", safeCount("SELECT COUNT(*) FROM t_fin_invoice WHERE DATE(created_at) = CURRENT_DATE"));
        dailyModuleCounts.put("production", safeCount("SELECT COUNT(*) FROM t_prd_ppd WHERE date = CURRENT_DATE"));
        dailyModuleCounts.put("payments", safeCount("SELECT COUNT(*) FROM t_pay_payment_collection WHERE payment_date = CURRENT_DATE"));
        dailyModuleCounts.put("expenses", safeCount("SELECT COUNT(*) FROM t_fin_expense WHERE date = CURRENT_DATE"));
        dailyModuleCounts.put("dispatches", safeCount("SELECT COUNT(*) FROM t_log_dispatch WHERE date = CURRENT_DATE"));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("enabled", enabled.get());
        res.put("windowDays", days);
        res.put("totalEvents", events.size());
        res.put("eventsByRoleToday", eventsByRoleToday);
        res.put("eventsByRoleWeek", eventsByRoleWeek);
        res.put("tasksCompletedByScreen", tasksByScreen);
        res.put("validationFailuresByField", validationFailures);
        res.put("slowestScreens", slowestScreens);
        res.put("errorsByScreen", errorsByScreen);
        res.put("unusedFeatures", unusedFeatures);
        res.put("dailyModuleCounts", dailyModuleCounts);
        return res;
    }

    private int safeCount(String sql) {
        try {
            Integer v = jdbcTemplate.queryForObject(sql, Integer.class);
            return v != null ? v : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    private static String trimMax(String v, int max) {
        return v.length() <= max ? v : v.substring(0, max);
    }
}
