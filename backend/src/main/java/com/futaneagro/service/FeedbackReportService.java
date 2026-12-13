package com.futaneagro.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.futaneagro.entity.AuditLog;
import com.futaneagro.entity.FeedbackReport;
import com.futaneagro.repository.AuditLogRepository;
import com.futaneagro.repository.FeedbackReportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class FeedbackReportService {

    private static final Logger log = LoggerFactory.getLogger(FeedbackReportService.class);
    private static final Set<String> VALID_STATUSES = Set.of("NEW", "CONFIRMED", "IN_PROGRESS", "FIXED", "WONT_FIX");
    private static final Set<String> VALID_SEVERITIES = Set.of("S1", "S2", "S3", "S4");

    private final FeedbackReportRepository repository;
    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public FeedbackReportService(FeedbackReportRepository repository,
                                 AuditLogRepository auditLogRepository,
                                 ObjectMapper objectMapper) {
        this.repository = repository;
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public FeedbackReport submitReport(Map<String, Object> payload, String authUsername, String authRole) {
        String whatDoing = trimMax(PiiScrubber.scrub(asStr(payload.get("whatDoing"))), 4000);
        String whatHappened = trimMax(PiiScrubber.scrub(asStr(payload.get("whatHappened"))), 4000);
        if (whatDoing.isBlank() || whatHappened.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please describe what you were doing and what happened.");
        }

        String severity = asStr(payload.get("severity")).toUpperCase(Locale.ROOT);
        if (!VALID_SEVERITIES.contains(severity)) {
            severity = "S3";
        }

        FeedbackReport report = new FeedbackReport();
        String datePart = OffsetDateTime.now(ZoneOffset.UTC).format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String randPart = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase(Locale.ROOT);
        report.setReferenceNo("FB-" + datePart + "-" + randPart);
        report.setUserId(trimMax(asStr(payload.get("userId")), 64));
        report.setUsername(trimMax(authUsername != null ? authUsername : "unknown", 120));
        report.setUserRole(trimMax(authRole != null ? authRole : "USER", 40));
        report.setScreenName(trimMax(asStr(payload.get("screenName")), 120));
        report.setRoutePath(trimMax(PiiScrubber.scrub(asStr(payload.get("routePath"))), 255));
        report.setModuleName(trimMax(asStr(payload.get("moduleName")), 80));
        report.setAppVersion(trimMax(asStr(payload.get("appVersion")), 64));
        report.setBrowserInfo(trimMax(asStr(payload.get("browserInfo")), 255));
        report.setScreenSize(trimMax(asStr(payload.get("screenSize")), 40));
        report.setLanguage(trimMax(asStr(payload.get("language")), 16));
        report.setClientTimeTz(trimMax(asStr(payload.get("clientTimeTz")), 120));
        report.setSeverity(severity);
        report.setStatus("NEW");
        report.setWhatDoing(whatDoing);
        report.setWhatHappened(whatHappened);
        report.setWhatExpected(trimMax(PiiScrubber.scrub(asStr(payload.get("whatExpected"))), 4000));

        String corrId = trimMax(asStr(payload.get("correlationId")), 64);
        if (corrId.isBlank()) {
            corrId = MDC.get("correlationId");
        }
        report.setCorrelationId(corrId);

        report.setApiCallsJson(trimMax(PiiScrubber.scrub(asStr(payload.get("apiCallsJson"))), 24000));
        report.setConsoleErrorsJson(trimMax(PiiScrubber.scrub(asStr(payload.get("consoleErrorsJson"))), 24000));

        String screenshot = asStr(payload.get("screenshotDataUrl"));
        if (screenshot.startsWith("data:image/") && screenshot.length() <= 1_500_000) {
            report.setScreenshotDataUrl(screenshot);
        }

        FeedbackReport saved = repository.save(report);
        tryCreateGitHubIssue(saved);
        return repository.save(saved);
    }

    @Transactional(readOnly = true)
    public List<FeedbackReport> searchReports(String status, String severity, String module, String user) {
        return repository.searchReports(status, severity, module, user);
    }

    @Transactional
    public FeedbackReport updateReport(Long id, Map<String, Object> body) {
        FeedbackReport report = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));

        String status = asStr(body.get("status")).toUpperCase(Locale.ROOT);
        if (!status.isBlank()) {
            if (!VALID_STATUSES.contains(status)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status: " + status);
            }
            report.setStatus(status);
            if ("FIXED".equals(status) || "WONT_FIX".equals(status)) {
                if (report.getResolvedAt() == null) {
                    report.setResolvedAt(OffsetDateTime.now(ZoneOffset.UTC));
                }
            } else {
                report.setResolvedAt(null);
            }
        }
        if (body.containsKey("fixedInVersion")) {
            report.setFixedInVersion(trimMax(asStr(body.get("fixedInVersion")), 64));
        }
        if (body.containsKey("triageNotes")) {
            report.setTriageNotes(trimMax(PiiScrubber.scrub(asStr(body.get("triageNotes"))), 4000));
        }
        if (body.containsKey("assignedTo")) {
            report.setAssignedTo(trimMax(asStr(body.get("assignedTo")), 120));
        }
        return repository.save(report);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAuditContext(Long id) {
        FeedbackReport report = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));
        List<AuditLog> logs = auditLogRepository.findByCorrelationOrUsername(
                report.getCorrelationId(), report.getUsername(), PageRequest.of(0, 20));
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("referenceNo", report.getReferenceNo());
        res.put("correlationId", report.getCorrelationId());
        res.put("auditLogs", logs);
        res.put("sentryQuery", report.getCorrelationId() != null && !report.getCorrelationId().isBlank()
                ? "correlationId:" + report.getCorrelationId()
                : "user:" + report.getUsername());
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getWeeklyReport(int days) {
        OffsetDateTime since = OffsetDateTime.now(ZoneOffset.UTC).minusDays(Math.max(1, days));
        List<FeedbackReport> recent = repository.findByCreatedAtAfterOrderByCreatedAtDesc(since);

        long opened = recent.size();
        long closed = recent.stream().filter(r -> "FIXED".equals(r.getStatus()) || "WONT_FIX".equals(r.getStatus())).count();

        Map<String, Double> medianHoursBySeverity = new LinkedHashMap<>();
        for (String sev : List.of("S1", "S2", "S3", "S4")) {
            List<Double> hours = recent.stream()
                    .filter(r -> sev.equals(r.getSeverity()) && r.getResolvedAt() != null && r.getCreatedAt() != null)
                    .map(r -> Duration.between(r.getCreatedAt(), r.getResolvedAt()).toMinutes() / 60.0)
                    .sorted()
                    .collect(Collectors.toList());
            if (!hours.isEmpty()) {
                int mid = hours.size() / 2;
                double med = (hours.size() % 2 == 0) ? (hours.get(mid - 1) + hours.get(mid)) / 2.0 : hours.get(mid);
                medianHoursBySeverity.put(sev, Math.round(med * 100.0) / 100.0);
            } else {
                medianHoursBySeverity.put(sev, null);
            }
        }

        List<Map<String, Object>> topScreens = recent.stream()
                .collect(Collectors.groupingBy(r -> safeLabel(r.getScreenName(), "Unknown"), Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(5)
                .map(e -> Map.<String, Object>of("screen", e.getKey(), "count", e.getValue()))
                .collect(Collectors.toList());

        List<Map<String, Object>> topErrors = recent.stream()
                .collect(Collectors.groupingBy(r -> trimMax(safeLabel(r.getWhatHappened(), ""), 120), Collectors.counting()))
                .entrySet().stream()
                .filter(e -> !e.getKey().isEmpty())
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(5)
                .map(e -> Map.<String, Object>of("message", e.getKey(), "count", e.getValue()))
                .collect(Collectors.toList());

        List<Map<String, Object>> repeatReports = recent.stream()
                .collect(Collectors.groupingBy(
                        r -> safeLabel(r.getScreenName(), "Unknown") + " | " + trimMax(safeLabel(r.getWhatHappened(), ""), 80),
                        Collectors.counting()))
                .entrySet().stream()
                .filter(e -> e.getValue() > 1)
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .map(e -> Map.<String, Object>of("signature", e.getKey(), "count", e.getValue()))
                .collect(Collectors.toList());

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("windowDays", days);
        report.put("generatedAt", OffsetDateTime.now(ZoneOffset.UTC).toString());
        report.put("openedCount", opened);
        report.put("closedCount", closed);
        report.put("medianHoursToFixBySeverity", medianHoursBySeverity);
        report.put("top5Screens", topScreens);
        report.put("top5Errors", topErrors);
        report.put("repeatReports", repeatReports);
        return report;
    }

    private void tryCreateGitHubIssue(FeedbackReport report) {
        String token = System.getenv("GITHUB_TOKEN");
        String repo = System.getenv("GITHUB_REPO");
        if (token == null || token.isBlank() || repo == null || !repo.contains("/")) {
            return;
        }
        try {
            String title = String.format("[%s] %s: %s",
                    report.getSeverity(),
                    safeLabel(report.getScreenName(), "ERP"),
                    trimMax(report.getWhatHappened().replace('\n', ' '), 80));
            String body = String.join("\n",
                    "**Reference:** " + report.getReferenceNo(),
                    "**Severity:** " + report.getSeverity(),
                    "**Version:** " + safeLabel(report.getAppVersion(), "unknown"),
                    "**Screen / Route:** " + safeLabel(report.getScreenName(), "-") + " (`" + safeLabel(report.getRoutePath(), "-") + "`)",
                    "**User Role:** " + safeLabel(report.getUserRole(), "-"),
                    "**Correlation ID:** `" + safeLabel(report.getCorrelationId(), "none") + "`",
                    "",
                    "### What user was doing",
                    report.getWhatDoing(),
                    "",
                    "### What happened",
                    report.getWhatHappened(),
                    "",
                    "### Expected",
                    safeLabel(report.getWhatExpected(), "_Not specified_")
            );

            Map<String, Object> reqJson = Map.of(
                    "title", title,
                    "body", PiiScrubber.scrub(body),
                    "labels", List.of("user-report", report.getSeverity().toLowerCase(Locale.ROOT))
            );
            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.github.com/repos/" + repo.trim() + "/issues"))
                    .timeout(Duration.ofSeconds(8))
                    .header("Authorization", "Bearer " + token.trim())
                    .header("Accept", "application/vnd.github+json")
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(reqJson)))
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                Map<?, ?> parsed = objectMapper.readValue(response.body(), Map.class);
                Object num = parsed.get("number");
                Object url = parsed.get("html_url");
                if (num instanceof Number) report.setGithubIssueNumber(((Number) num).intValue());
                if (url != null) report.setGithubIssueUrl(url.toString());
            } else {
                log.warn("GitHub issue creation skipped/failed status={} ref={}", response.statusCode(), report.getReferenceNo());
            }
        } catch (Exception ex) {
            log.warn("GitHub issue creation error ref={}: {}", report.getReferenceNo(), ex.getMessage());
        }
    }

    private static String asStr(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private static String safeLabel(String val, String fallback) {
        return (val == null || val.isBlank()) ? fallback : val;
    }

    private static String trimMax(String val, int max) {
        if (val == null) return "";
        return val.length() <= max ? val : val.substring(0, max);
    }
}
