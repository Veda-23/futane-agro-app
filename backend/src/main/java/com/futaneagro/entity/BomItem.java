package com.futaneagro.entity;

import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.Where;

import javax.persistence.*;
import java.math.BigDecimal;

/**
 * <h1>BomItem Entity (Bill of Materials per Crate Type)</h1>
 * <p>
 * Maps to {@code t_prd_bom}. Defines standard raw material weight (kg per crate)
 * and standard process wastage percentage for each crate type.
 * </p>
 */
@Entity
@Table(name = "t_prd_bom", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"crate_type", "raw_material_name"})
})
@Where(clause = "is_active = true AND is_deleted = false")
@SQLDelete(sql = "UPDATE t_prd_bom SET is_deleted = true, is_active = false, deleted_date = NOW() WHERE id = ?")
public class BomItem extends BaseEntity {

    @Column(name = "crate_type", nullable = false, length = 100)
    private String crateType;

    @Column(name = "material_type", length = 50)
    private String materialType = "Plastic";

    @Column(name = "raw_material_name", nullable = false, length = 100)
    private String rawMaterialName;

    @Column(name = "kg_per_crate", nullable = false, precision = 10, scale = 4)
    private BigDecimal kgPerCrate;

    @Column(name = "standard_wastage_pct", precision = 5, scale = 2)
    private BigDecimal standardWastagePct = BigDecimal.ZERO;

    public BomItem() {}

    public BomItem(String crateType, String rawMaterialName, BigDecimal kgPerCrate, BigDecimal standardWastagePct) {
        this.crateType = crateType;
        this.rawMaterialName = rawMaterialName;
        this.kgPerCrate = kgPerCrate;
        this.standardWastagePct = standardWastagePct != null ? standardWastagePct : BigDecimal.ZERO;
    }

    public String getCrateType() { return crateType; }
    public void setCrateType(String crateType) { this.crateType = crateType; }

    public String getMaterialType() { return materialType; }
    public void setMaterialType(String materialType) { this.materialType = materialType; }

    public String getRawMaterialName() { return rawMaterialName; }
    public void setRawMaterialName(String rawMaterialName) { this.rawMaterialName = rawMaterialName; }

    public BigDecimal getKgPerCrate() { return kgPerCrate; }
    public void setKgPerCrate(BigDecimal kgPerCrate) { this.kgPerCrate = kgPerCrate; }

    public BigDecimal getStandardWastagePct() { return standardWastagePct; }
    public void setStandardWastagePct(BigDecimal standardWastagePct) { this.standardWastagePct = standardWastagePct; }
}
