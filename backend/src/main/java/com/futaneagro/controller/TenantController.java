package com.futaneagro.controller;

import com.futaneagro.dto.TenantRequestDTO;
import com.futaneagro.entity.Tenant;
import com.futaneagro.repository.TenantRepository;
import com.futaneagro.service.AuditService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * SUPER_ADMIN Master Client Hub API for managing white-label client projects / tenants.
 * Persists metadata in {@code t_core_tenant} without altering existing transactional tables.
 */
@RestController
@RequestMapping("/api/admin/tenants")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class TenantController {

    @Autowired
    private TenantRepository tenantRepository;

    @Autowired(required = false)
    private AuditService auditService;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<Tenant>> listTenants() {
        List<Tenant> tenants = tenantRepository.findByIsActiveTrueOrderByCreatedAtDesc();
        return ResponseEntity.ok(tenants);
    }

    /**
     * Returns the configuration metadata for a single active tenant (used by template switching).
     */
    @GetMapping("/{id}/config")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getTenantConfig(@PathVariable String id) {
        Optional<Tenant> opt = tenantRepository.findByIdAndIsActiveTrue(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Tenant not found"));
        }
        Tenant t = opt.get();
        return ResponseEntity.ok(Map.of(
                "id", t.getId(),
                "slug", t.getSlug(),
                "companyName", t.getCompanyName(),
                "industryId", t.getIndustryId(),
                "status", t.getStatus(),
                "domain", t.getDomain() != null ? t.getDomain() : "",
                "primaryColor", t.getPrimaryColor() != null ? t.getPrimaryColor() : "#0B6B50"
        ));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> createTenant(@Valid @RequestBody TenantRequestDTO dto) {
        String name = dto.getCompanyName().trim();
        String baseSlug = name.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (baseSlug.isEmpty()) {
            baseSlug = "client";
        }
        String slug = baseSlug;
        int suffix = 1;
        while (tenantRepository.existsBySlugIgnoreCase(slug)) {
            slug = baseSlug + "-" + (++suffix);
        }

        Tenant tenant = new Tenant();
        tenant.setSlug(slug);
        tenant.setCompanyName(name);
        tenant.setIndustryId(dto.getIndustryId().trim());
        tenant.setStatus(dto.getStatus() != null ? dto.getStatus().trim().toUpperCase(Locale.ROOT) : "ACTIVE");
        tenant.setDomain(dto.getDomain() != null ? dto.getDomain().trim() : null);
        tenant.setPrimaryColor(dto.getPrimaryColor() != null && !dto.getPrimaryColor().isBlank() ? dto.getPrimaryColor().trim() : "#0B6B50");
        tenant.setNotes(dto.getNotes() != null ? dto.getNotes().trim() : null);
        tenant.setIsActive(true);

        Tenant saved = tenantRepository.save(tenant);
        if (auditService != null) {
            auditService.log("TENANT_CREATED", "t_core_tenant", "Created tenant: " + saved.getCompanyName() + " (" + saved.getIndustryId() + ")");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> updateTenant(@PathVariable String id, @Valid @RequestBody TenantRequestDTO dto) {
        Optional<Tenant> opt = tenantRepository.findByIdAndIsActiveTrue(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Tenant not found"));
        }
        Tenant tenant = opt.get();
        tenant.setCompanyName(dto.getCompanyName().trim());
        tenant.setIndustryId(dto.getIndustryId().trim());
        if (dto.getStatus() != null && !dto.getStatus().isBlank()) {
            tenant.setStatus(dto.getStatus().trim().toUpperCase(Locale.ROOT));
        }
        tenant.setDomain(dto.getDomain() != null ? dto.getDomain().trim() : null);
        if (dto.getPrimaryColor() != null && !dto.getPrimaryColor().isBlank()) {
            tenant.setPrimaryColor(dto.getPrimaryColor().trim());
        }
        tenant.setNotes(dto.getNotes() != null ? dto.getNotes().trim() : null);

        Tenant saved = tenantRepository.save(tenant);
        if (auditService != null) {
            auditService.log("TENANT_UPDATED", "t_core_tenant", "Updated tenant: " + saved.getCompanyName());
        }
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteTenant(@PathVariable String id) {
        Optional<Tenant> opt = tenantRepository.findByIdAndIsActiveTrue(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Tenant not found"));
        }
        if (tenantRepository.countByIsActiveTrue() <= 1) {
            return ResponseEntity.badRequest().body(Map.of("error", "Cannot delete the last active client project."));
        }
        Tenant tenant = opt.get();
        tenant.setIsActive(false);
        tenantRepository.save(tenant);
        if (auditService != null) {
            auditService.log("TENANT_DELETED", "t_core_tenant", "Soft-deleted tenant: " + tenant.getCompanyName());
        }
        return ResponseEntity.ok(Map.of("success", true, "id", id));
    }
}
