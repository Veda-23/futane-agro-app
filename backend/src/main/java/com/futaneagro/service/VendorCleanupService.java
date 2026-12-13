package com.futaneagro.service;

import com.futaneagro.entity.Vendor;
import com.futaneagro.repository.RawMaterialRepository;
import com.futaneagro.repository.VendorRepository;
import com.futaneagro.util.GstValidationUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Vendor Data-Quality Audit, GST Blind-Index Backfill, and Safe Merge Service.
 */
@Service
public class VendorCleanupService {

    private static final Pattern TIMESTAMP_NAME_PATTERN = Pattern.compile(".*[0-9]{13,}.*");

    private final VendorRepository vendorRepository;
    private final RawMaterialRepository rawMaterialRepository;
    private final AuditService auditService;

    public VendorCleanupService(VendorRepository vendorRepository,
                                RawMaterialRepository rawMaterialRepository,
                                AuditService auditService) {
        this.vendorRepository = vendorRepository;
        this.rawMaterialRepository = rawMaterialRepository;
        this.auditService = auditService;
    }

    /** Populates {@code gstHash} for any vendor missing it, in batches of 50. */
    @Transactional
    public int backfillGstHashes() {
        List<Vendor> vendors = vendorRepository.findAll();
        List<Vendor> dirty = new ArrayList<>();
        for (Vendor v : vendors) {
            if (v.getGstNumber() != null && !v.getGstNumber().isBlank()) {
                String hash = GstValidationUtil.computeBlindIndex(v.getGstNumber());
                if (hash != null && !hash.equals(v.getGstHash())) {
                    v.setGstHash(hash);
                    dirty.add(v);
                }
            }
        }
        for (int i = 0; i < dirty.size(); i += 50) {
            vendorRepository.saveAll(dirty.subList(i, Math.min(i + 50, dirty.size())));
        }
        if (!dirty.isEmpty()) {
            auditService.log("VENDOR_GST_HASH_BACKFILL", "t_crm_vendor", null,
                    "Updated gst_hash for " + dirty.size() + " vendors");
        }
        return dirty.size();
    }

    /** Audits active vendors for timestamp-corrupted names, missing mobile, and duplicate GSTINs. */
    @Transactional(readOnly = true)
    public Map<String, Object> auditDataQuality() {
        List<Vendor> all = vendorRepository.findAll();
        List<Map<String, Object>> timestampVendors = new ArrayList<>();
        List<Map<String, Object>> missingMobileVendors = new ArrayList<>();
        Map<String, List<Vendor>> byGstHash = new LinkedHashMap<>();

        for (Vendor v : all) {
            if (v.getVendorName() != null && TIMESTAMP_NAME_PATTERN.matcher(v.getVendorName()).matches()) {
                timestampVendors.add(toSummary(v));
            }
            if (v.getMobile() == null || v.getMobile().trim().isEmpty()) {
                missingMobileVendors.add(toSummary(v));
            }
            String hash = v.getGstHash();
            if (hash == null && v.getGstNumber() != null && !v.getGstNumber().isBlank()) {
                hash = GstValidationUtil.computeBlindIndex(v.getGstNumber());
            }
            if (hash != null) {
                byGstHash.computeIfAbsent(hash, k -> new ArrayList<>()).add(v);
            }
        }

        List<Map<String, Object>> duplicateGstGroups = byGstHash.entrySet().stream()
                .filter(e -> e.getValue().size() > 1)
                .map(e -> {
                    Map<String, Object> group = new LinkedHashMap<>();
                    group.put("gstHash", e.getKey());
                    group.put("count", e.getValue().size());
                    group.put("vendors", e.getValue().stream().map(this::toSummary).collect(Collectors.toList()));
                    return group;
                })
                .collect(Collectors.toList());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalVendors", all.size());
        result.put("timestampVendorsCount", timestampVendors.size());
        result.put("timestampVendors", timestampVendors);
        result.put("missingMobileCount", missingMobileVendors.size());
        result.put("missingMobileVendors", missingMobileVendors);
        result.put("duplicateGstGroupsCount", duplicateGstGroups.size());
        result.put("duplicateGstGroups", duplicateGstGroups);
        return result;
    }

    /**
     * Safely merges duplicate vendors into {@code survivorId} by re-pointing {@code t_inv_raw_material.vendor_id}
     * and soft-deleting the duplicate records.
     */
    @Transactional
    public Map<String, Object> mergeVendors(String survivorId, List<String> duplicateIds) {
        if (survivorId == null || duplicateIds == null || duplicateIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "survivorId and duplicateIds are required.");
        }
        Vendor survivor = vendorRepository.findById(survivorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Survivor vendor not found"));

        int reassignedRawMaterials = 0;
        int mergedCount = 0;
        for (String dupId : duplicateIds) {
            if (dupId == null || dupId.equals(survivorId)) continue;
            Vendor dup = vendorRepository.findById(dupId).orElse(null);
            if (dup == null) continue;

            if ((survivor.getMobile() == null || survivor.getMobile().isBlank()) && dup.getMobile() != null) {
                survivor.setMobile(dup.getMobile());
            }
            if ((survivor.getAddress() == null || survivor.getAddress().isBlank()) && dup.getAddress() != null) {
                survivor.setAddress(dup.getAddress());
            }
            if ((survivor.getGstNumber() == null || survivor.getGstNumber().isBlank()) && dup.getGstNumber() != null) {
                survivor.setGstNumber(dup.getGstNumber());
                survivor.setGstHash(GstValidationUtil.computeBlindIndex(dup.getGstNumber()));
            }

            reassignedRawMaterials += rawMaterialRepository.reassignVendor(dup.getId(), survivor);
            dup.setIsActive(false);
            dup.setIsDeleted(true);
            dup.setDeletedBy("VENDOR_CLEANUP");
            dup.setDeletedDate(LocalDateTime.now());
            vendorRepository.save(dup);
            mergedCount++;
        }

        vendorRepository.save(survivor);
        auditService.log("VENDOR_MERGE", "t_crm_vendor", String.join(",", duplicateIds),
                "Merged " + mergedCount + " vendors into " + survivorId + "; reassigned " + reassignedRawMaterials + " raw materials");

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("survivorId", survivorId);
        resp.put("mergedCount", mergedCount);
        resp.put("reassignedRawMaterials", reassignedRawMaterials);
        return resp;
    }

    private Map<String, Object> toSummary(Vendor v) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", v.getId());
        m.put("vendorId", v.getVendorId());
        m.put("vendorName", v.getVendorName());
        m.put("mobile", v.getMobile());
        m.put("status", v.getStatus() != null ? v.getStatus() : "ACTIVE");
        m.put("paymentTermsDays", v.getPaymentTermsDays());
        return m;
    }
}
