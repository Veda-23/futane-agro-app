package com.futaneagro.entity;

import com.futaneagro.security.AttributeEncryptor;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.Where;

import javax.persistence.*;

/**
 * <h1>Vendor Entity (Supplier Directory & Procurement Master)</h1>
 * <p>
 * Maps to table {@code t_crm_vendor}. Catalogs suppliers providing polymer granules, masterbatches,
 * packaging material, machinery spares, and industrial maintenance services.
 * </p>
 *
 * <h3>Key Security & Business Invariants:</h3>
 * <ul>
 *   <li><b>Data Encryption:</b> The supplier's GSTIN ({@code gstNumber}) is encrypted at rest using AES-256 via
 *       {@link com.futaneagro.security.AttributeEncryptor}.</li>
 *   <li><b>Unique Identity:</b> Enforces unique constraints on supplier name ({@code vendor_name}) and mobile number ({@code mobile}).</li>
 *   <li><b>Procurement Relation:</b> Linked to inward raw material records in {@link RawMaterial}.</li>
 * </ul>
 *
 * @author Futane Agro ERP Architecture Team
 * @version 2.0
 */
@Entity
@Table(name = "t_crm_vendor", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"vendor_name"}),
    @UniqueConstraint(columnNames = {"mobile"})
}, indexes = {
    @Index(name = "idx_vendor_name", columnList = "vendor_name"),
    @Index(name = "idx_vendor_mobile", columnList = "mobile"),
    @Index(name = "idx_vendor_active_deleted", columnList = "is_active, is_deleted"),
    @Index(name = "idx_vendor_gst_hash", columnList = "gst_hash")
})
@Where(clause = "is_active = true AND is_deleted = false")
@SQLDelete(sql = "UPDATE t_crm_vendor SET is_deleted = true, is_active = false, deleted_date = NOW() WHERE id = ?")
@com.fasterxml.jackson.annotation.JsonIgnoreProperties(value = {"hibernateLazyInitializer", "handler"}, ignoreUnknown = true)
public class Vendor extends BaseEntity {
    @Column(name = "vendor_id")
    private Integer vendorId;

    @Column(name = "vendor_name", nullable = false, length = 100)
    private String vendorName;

    @Column(name = "mobile", length = 20)
    private String mobile;

    @Column(name = "address", length = 255)
    private String address;

    @Column(name = "gst_number")
    @Convert(converter = AttributeEncryptor.class)
    private String gstNumber;

    /** Deterministic SHA-256 blind index of normalized uppercase GSTIN for duplicate detection. */
    @Column(name = "gst_hash", length = 64)
    private String gstHash;

    /** Default credit period in days for procurement bills (nullable for expand compatibility). */
    @Column(name = "payment_terms_days")
    private Integer paymentTermsDays;

    /** Supplier operational status: ACTIVE or BLOCKED (blocked vendors cannot receive new POs). */
    @Column(name = "status", length = 20)
    private String status;

    /** JSON array or comma-separated list of preferred raw material names supplied by this vendor. */
    @Column(name = "preferred_materials", columnDefinition = "TEXT")
    private String preferredMaterials;

    public Vendor() {}

    public Integer getVendorId() {
        return vendorId;
    }

    public void setVendorId(Integer vendorId) {
        this.vendorId = vendorId;
    }

    public String getVendorName() {
        return vendorName;
    }

    public void setVendorName(String vendorName) {
        this.vendorName = vendorName;
    }

    public String getMobile() {
        return mobile;
    }

    public void setMobile(String mobile) {
        this.mobile = mobile;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getGstNumber() {
        return gstNumber;
    }

    public void setGstNumber(String gstNumber) {
        this.gstNumber = gstNumber;
    }

    public String getGstHash() {
        return gstHash;
    }

    public void setGstHash(String gstHash) {
        this.gstHash = gstHash;
    }

    public Integer getPaymentTermsDays() {
        return paymentTermsDays;
    }

    public void setPaymentTermsDays(Integer paymentTermsDays) {
        this.paymentTermsDays = paymentTermsDays;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPreferredMaterials() {
        return preferredMaterials;
    }

    public void setPreferredMaterials(String preferredMaterials) {
        this.preferredMaterials = preferredMaterials;
    }
}
