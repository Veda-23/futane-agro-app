package com.futaneagro.entity;

import javax.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Persistent Tenant / Client Project registry for the Master Client Hub.
 * Stores white-label branding & industry template metadata per client company.
 * Used as the canonical tenant ID source for shared-schema multi-tenant isolation.
 */
@Entity
@Table(name = "t_core_tenant", indexes = {
    @Index(name = "idx_tenant_slug", columnList = "slug", unique = true),
    @Index(name = "idx_tenant_active", columnList = "is_active")
})
public class Tenant {

    public static final String DEFAULT_TENANT_ID = "futane_agro_default";
    public static final String DEFAULT_TENANT_SLUG = "futane-agro-default";

    @Id
    @Column(name = "id", length = 64, nullable = false)
    private String id = "cli_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);

    @Column(name = "slug", length = 100, nullable = false, unique = true)
    private String slug;

    @Column(name = "company_name", length = 160, nullable = false)
    private String companyName;

    @Column(name = "industry_id", length = 64, nullable = false)
    private String industryId = "agri_plastics";

    @Column(name = "status", length = 24, nullable = false)
    private String status = "ACTIVE";

    @Column(name = "domain", length = 200)
    private String domain;

    @Column(name = "primary_color", length = 32)
    private String primaryColor = "#0B6B50";

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        if (this.id == null || this.id.isBlank()) {
            this.id = "cli_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        }
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.isActive == null) this.isActive = true;
        if (this.status == null || this.status.isBlank()) this.status = "ACTIVE";
        if (this.industryId == null || this.industryId.isBlank()) this.industryId = "agri_plastics";
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }

    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }

    public String getIndustryId() { return industryId; }
    public void setIndustryId(String industryId) { this.industryId = industryId; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getDomain() { return domain; }
    public void setDomain(String domain) { this.domain = domain; }

    public String getPrimaryColor() { return primaryColor; }
    public void setPrimaryColor(String primaryColor) { this.primaryColor = primaryColor; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
