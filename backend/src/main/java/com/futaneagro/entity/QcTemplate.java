package com.futaneagro.entity;

import javax.persistence.*;

/**
 * Configurable QC check template per raw material ({@code t_p2p_qc_template}).
 */
@Entity
@Table(name = "t_p2p_qc_template", uniqueConstraints = {
    @UniqueConstraint(name = "uk_p2p_qc_mat", columnNames = {"material_name"})
})
public class QcTemplate extends BaseEntity {

    @Column(name = "material_name", nullable = false, length = 100)
    private String materialName;

    /** JSON array of QC check definitions, e.g. [{"name":"Moisture %","type":"NUMBER","max":0.5}]. */
    @Column(name = "checks_json", nullable = false, columnDefinition = "TEXT")
    private String checksJson = "[]";

    @Column(name = "requires_expiry", nullable = false)
    private boolean requiresExpiry = false;

    @Column(name = "default_shelf_life_days")
    private Integer defaultShelfLifeDays;

    public QcTemplate() {}

    public String getMaterialName() { return materialName; }
    public void setMaterialName(String materialName) { this.materialName = materialName; }

    public String getChecksJson() { return checksJson; }
    public void setChecksJson(String checksJson) { this.checksJson = checksJson; }

    public boolean isRequiresExpiry() { return requiresExpiry; }
    public void setRequiresExpiry(boolean requiresExpiry) { this.requiresExpiry = requiresExpiry; }

    public Integer getDefaultShelfLifeDays() { return defaultShelfLifeDays; }
    public void setDefaultShelfLifeDays(Integer defaultShelfLifeDays) { this.defaultShelfLifeDays = defaultShelfLifeDays; }
}
