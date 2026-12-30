package com.futaneagro.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Size;

public class TenantRequestDTO {

    @NotBlank(message = "Company name is required")
    @Size(min = 2, max = 160, message = "Company name must be between 2 and 160 characters")
    private String companyName;

    @NotBlank(message = "Industry template is required")
    @Size(max = 64)
    private String industryId = "agri_plastics";

    @Pattern(regexp = "ACTIVE|TRIAL|PAUSED", message = "Status must be ACTIVE, TRIAL, or PAUSED")
    private String status = "ACTIVE";

    @Size(max = 200)
    private String domain;

    @Size(max = 32)
    private String primaryColor;

    @Size(max = 1000)
    private String notes;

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
}
