package com.futaneagro.entity;

import javax.persistence.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/**
 * Privacy-friendly adoption event (NO username, NO userId, NO field values, NO rupee amounts).
 */
@Entity
@Table(name = "adoption_event")
public class AdoptionEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "event_date", nullable = false)
    private LocalDate eventDate;

    @Column(name = "event_type", nullable = false, length = 48)
    private String eventType;

    @Column(name = "user_role", nullable = false, length = 40)
    private String userRole;

    @Column(name = "screen_name", nullable = false, length = 80)
    private String screenName;

    @Column(name = "field_name", length = 80)
    private String fieldName;

    @Column(name = "duration_ms")
    private Integer durationMs;

    @Column(name = "success", nullable = false)
    private Boolean success = Boolean.TRUE;

    @Column(name = "app_version", length = 64)
    private String appVersion;

    @PrePersist
    public void onCreate() {
        if (this.createdAt == null) this.createdAt = OffsetDateTime.now(ZoneOffset.UTC);
        if (this.eventDate == null) this.eventDate = LocalDate.now(ZoneOffset.UTC);
        if (this.success == null) this.success = Boolean.TRUE;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDate getEventDate() { return eventDate; }
    public void setEventDate(LocalDate eventDate) { this.eventDate = eventDate; }
    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public String getUserRole() { return userRole; }
    public void setUserRole(String userRole) { this.userRole = userRole; }
    public String getScreenName() { return screenName; }
    public void setScreenName(String screenName) { this.screenName = screenName; }
    public String getFieldName() { return fieldName; }
    public void setFieldName(String fieldName) { this.fieldName = fieldName; }
    public Integer getDurationMs() { return durationMs; }
    public void setDurationMs(Integer durationMs) { this.durationMs = durationMs; }
    public Boolean getSuccess() { return success; }
    public void setSuccess(Boolean success) { this.success = success; }
    public String getAppVersion() { return appVersion; }
    public void setAppVersion(String appVersion) { this.appVersion = appVersion; }
}
