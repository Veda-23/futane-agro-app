package com.futaneagro.entity;

import javax.persistence.*;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/**
 * Persisted user-submitted bug report, issue, or feature suggestion with scrubbed telemetry.
 */
@Entity
@Table(name = "feedback_report")
public class FeedbackReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "reference_no", nullable = false, unique = true, length = 32)
    private String referenceNo;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Column(name = "resolved_at")
    private OffsetDateTime resolvedAt;

    @Column(name = "user_id", length = 64)
    private String userId;

    @Column(name = "username", length = 120)
    private String username;

    @Column(name = "user_role", length = 40)
    private String userRole;

    @Column(name = "screen_name", length = 120)
    private String screenName;

    @Column(name = "route_path", length = 255)
    private String routePath;

    @Column(name = "module_name", length = 80)
    private String moduleName;

    @Column(name = "app_version", length = 64)
    private String appVersion;

    @Column(name = "browser_info", length = 255)
    private String browserInfo;

    @Column(name = "screen_size", length = 40)
    private String screenSize;

    @Column(name = "language", length = 16)
    private String language;

    @Column(name = "client_time_tz", length = 120)
    private String clientTimeTz;

    @Column(name = "severity", nullable = false, length = 16)
    private String severity;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "NEW";

    @Column(name = "fixed_in_version", length = 64)
    private String fixedInVersion;

    @Column(name = "what_doing", nullable = false, columnDefinition = "TEXT")
    private String whatDoing;

    @Column(name = "what_happened", nullable = false, columnDefinition = "TEXT")
    private String whatHappened;

    @Column(name = "what_expected", columnDefinition = "TEXT")
    private String whatExpected;

    @Column(name = "correlation_id", length = 64)
    private String correlationId;

    @Column(name = "api_calls_json", columnDefinition = "TEXT")
    private String apiCallsJson;

    @Column(name = "console_errors_json", columnDefinition = "TEXT")
    private String consoleErrorsJson;

    @Column(name = "screenshot_data_url", columnDefinition = "TEXT")
    private String screenshotDataUrl;

    @Column(name = "github_issue_number")
    private Integer githubIssueNumber;

    @Column(name = "github_issue_url", length = 500)
    private String githubIssueUrl;

    @Column(name = "triage_notes", columnDefinition = "TEXT")
    private String triageNotes;

    @Column(name = "assigned_to", length = 120)
    private String assignedTo;

    @PrePersist
    public void onCreate() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (this.createdAt == null) this.createdAt = now;
        this.updatedAt = now;
        if (this.status == null || this.status.isBlank()) this.status = "NEW";
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getReferenceNo() { return referenceNo; }
    public void setReferenceNo(String referenceNo) { this.referenceNo = referenceNo; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
    public OffsetDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(OffsetDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getUserRole() { return userRole; }
    public void setUserRole(String userRole) { this.userRole = userRole; }
    public String getScreenName() { return screenName; }
    public void setScreenName(String screenName) { this.screenName = screenName; }
    public String getRoutePath() { return routePath; }
    public void setRoutePath(String routePath) { this.routePath = routePath; }
    public String getModuleName() { return moduleName; }
    public void setModuleName(String moduleName) { this.moduleName = moduleName; }
    public String getAppVersion() { return appVersion; }
    public void setAppVersion(String appVersion) { this.appVersion = appVersion; }
    public String getBrowserInfo() { return browserInfo; }
    public void setBrowserInfo(String browserInfo) { this.browserInfo = browserInfo; }
    public String getScreenSize() { return screenSize; }
    public void setScreenSize(String screenSize) { this.screenSize = screenSize; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getClientTimeTz() { return clientTimeTz; }
    public void setClientTimeTz(String clientTimeTz) { this.clientTimeTz = clientTimeTz; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getFixedInVersion() { return fixedInVersion; }
    public void setFixedInVersion(String fixedInVersion) { this.fixedInVersion = fixedInVersion; }
    public String getWhatDoing() { return whatDoing; }
    public void setWhatDoing(String whatDoing) { this.whatDoing = whatDoing; }
    public String getWhatHappened() { return whatHappened; }
    public void setWhatHappened(String whatHappened) { this.whatHappened = whatHappened; }
    public String getWhatExpected() { return whatExpected; }
    public void setWhatExpected(String whatExpected) { this.whatExpected = whatExpected; }
    public String getCorrelationId() { return correlationId; }
    public void setCorrelationId(String correlationId) { this.correlationId = correlationId; }
    public String getApiCallsJson() { return apiCallsJson; }
    public void setApiCallsJson(String apiCallsJson) { this.apiCallsJson = apiCallsJson; }
    public String getConsoleErrorsJson() { return consoleErrorsJson; }
    public void setConsoleErrorsJson(String consoleErrorsJson) { this.consoleErrorsJson = consoleErrorsJson; }
    public String getScreenshotDataUrl() { return screenshotDataUrl; }
    public void setScreenshotDataUrl(String screenshotDataUrl) { this.screenshotDataUrl = screenshotDataUrl; }
    public Integer getGithubIssueNumber() { return githubIssueNumber; }
    public void setGithubIssueNumber(Integer githubIssueNumber) { this.githubIssueNumber = githubIssueNumber; }
    public String getGithubIssueUrl() { return githubIssueUrl; }
    public void setGithubIssueUrl(String githubIssueUrl) { this.githubIssueUrl = githubIssueUrl; }
    public String getTriageNotes() { return triageNotes; }
    public void setTriageNotes(String triageNotes) { this.triageNotes = triageNotes; }
    public String getAssignedTo() { return assignedTo; }
    public void setAssignedTo(String assignedTo) { this.assignedTo = assignedTo; }
}
