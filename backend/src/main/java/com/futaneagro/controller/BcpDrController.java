package com.futaneagro.controller;

import com.futaneagro.entity.PaperFormRegistry;
import com.futaneagro.entity.RestoreDrillLog;
import com.futaneagro.repository.PaperFormRegistryRepository;
import com.futaneagro.repository.RestoreDrillLogRepository;
import com.futaneagro.service.*;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.io.File;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Business Continuity & Disaster Recovery API:
 * - Emergency Read-Only Mode status & Super Admin toggle
 * - Restore Drill results ("last successful restore test")
 * - Secure Backup Bundle creation & double-confirmed Super Admin download
 * - Post-Downtime Backfill Mode (duplicate guard + missing paper form reconciliation)
 */
@RestController
@RequestMapping("/api")
public class BcpDrController {

    private final EmergencyModeService emergencyModeService;
    private final RestoreDrillLogRepository drillLogRepository;
    private final ScheduledBackupService scheduledBackupService;
    private final PaperFormRegistryRepository paperFormRepository;
    private final FeatureFlagService featureFlagService;
    private final AuditService auditService;

    public BcpDrController(EmergencyModeService emergencyModeService,
                           RestoreDrillLogRepository drillLogRepository,
                           ScheduledBackupService scheduledBackupService,
                           PaperFormRegistryRepository paperFormRepository,
                           FeatureFlagService featureFlagService,
                           AuditService auditService) {
        this.emergencyModeService = emergencyModeService;
        this.drillLogRepository = drillLogRepository;
        this.scheduledBackupService = scheduledBackupService;
        this.paperFormRepository = paperFormRepository;
        this.featureFlagService = featureFlagService;
        this.auditService = auditService;
    }

    // ─── Emergency Read-Only Mode ───────────────────────────────────────────────

    @GetMapping("/system/emergency-status")
    public Map<String, Object> getEmergencyStatus() {
        return emergencyModeService.getStatus();
    }

    @PostMapping("/admin/emergency-readonly")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> setEmergencyReadOnly(@RequestBody Map<String, Object> body) {
        boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
        String reason = (String) body.get("reason");
        return emergencyModeService.setManualReadOnly(enabled, reason);
    }

    // ─── Restore Drill Logs & Secure Backup Download ────────────────────────────

    @GetMapping("/admin/governance/restore-drills")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','ACCOUNTANT')")
    public Map<String, Object> getRestoreDrills() {
        Optional<RestoreDrillLog> lastPass = drillLogRepository.findTopByStatusOrderByExecutedAtDesc("PASS");
        List<RestoreDrillLog> recent = drillLogRepository.findTop20ByOrderByExecutedAtDesc();
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("lastSuccessfulRestoreTest", lastPass.orElse(null));
        res.put("recentDrills", recent);
        return res;
    }

    @PostMapping("/admin/governance/restore-drills")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public RestoreDrillLog recordRestoreDrill(@RequestBody RestoreDrillLog logEntry) {
        return drillLogRepository.save(logEntry);
    }

    @PostMapping("/settings/backup/bundle")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> runFullBackupBundle() {
        Map<String, Object> res = scheduledBackupService.createFullBackupBundle();
        auditService.log("BACKUP_BUNDLE_CREATED", "backups", null, String.valueOf(res.get("bundleFile")));
        return res;
    }

    /** Secure Super Admin backup download requiring second confirmation ({@code confirm=true}). */
    @GetMapping("/settings/backups/download/{filename:.+}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Resource> downloadBackup(@PathVariable String filename,
                                                   @RequestParam(defaultValue = "false") boolean confirm) {
        if (!confirm) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Second confirmation required: pass ?confirm=true to download encrypted backup.");
        }
        if (filename.contains("/") || filename.contains("\\") || filename.contains("..")
                || !filename.matches("^[a-zA-Z0-9_\\-\\.]+\\.(sql|dump|zip|enc)$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid backup filename.");
        }
        try {
            File folder = new File("backups").getCanonicalFile();
            File target = new File(folder, filename).getCanonicalFile();
            if (!target.toPath().startsWith(folder.toPath()) || !target.exists() || !target.isFile()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Backup file not found.");
            }
            auditService.log("BACKUP_DOWNLOADED", "backups", null, filename);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + target.getName() + "\"")
                    .header(HttpHeaders.CACHE_CONTROL, "no-store, max-age=0")
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .body(new FileSystemResource(target));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Download failed");
        }
    }

    // ─── Safe Re-Entry After Downtime (Backfill Mode) ───────────────────────────

    @PostMapping("/backfill/register-paper-form")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT')")
    @Transactional
    public PaperFormRegistry registerPaperForm(@RequestBody PaperFormRegistry req) {
        featureFlagService.assertEnabled(FeatureFlagService.BACKFILL_MODE);
        if (req.getModuleName() == null || req.getModuleName().isBlank()
                || req.getPaperFormNo() == null || req.getPaperFormNo().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "moduleName and paperFormNo are required.");
        }
        String mod = req.getModuleName().trim().toUpperCase(Locale.ROOT);
        String formNo = req.getPaperFormNo().trim().toUpperCase(Locale.ROOT);
        if (paperFormRepository.findByModuleNameAndPaperFormNo(mod, formNo).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Duplicate paper form blocked: " + mod + " / " + formNo + " has already been entered.");
        }
        PaperFormRegistry entry = new PaperFormRegistry();
        entry.setModuleName(mod);
        entry.setPaperFormNo(formNo);
        entry.setTransactionDate(req.getTransactionDate() != null ? req.getTransactionDate() : LocalDate.now());
        entry.setEntryDate(LocalDate.now());
        entry.setLateEntry(true);
        entry.setLinkedRecordId(req.getLinkedRecordId());
        entry.setEnteredBy(auditService.getCurrentUser());
        entry.setNotes(req.getNotes());

        PaperFormRegistry saved = paperFormRepository.save(entry);
        auditService.log("LATE_ENTRY_BACKFILL", "t_sys_paper_form_registry", null,
                mod + " #" + formNo + " txDate=" + saved.getTransactionDate());
        return saved;
    }

    @GetMapping("/backfill/reconciliation")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTANT')")
    @Transactional(readOnly = true)
    public Map<String, Object> reconcilePaperForms(
            @RequestParam String moduleName,
            @RequestParam String prefix,
            @RequestParam int startNo,
            @RequestParam int endNo) {
        featureFlagService.assertEnabled(FeatureFlagService.BACKFILL_MODE);
        String mod = moduleName.trim().toUpperCase(Locale.ROOT);
        List<PaperFormRegistry> entered = paperFormRepository.findByModuleNameOrderByPaperFormNoAsc(mod);
        Set<String> enteredSet = entered.stream().map(PaperFormRegistry::getPaperFormNo).collect(Collectors.toSet());

        List<String> missing = new ArrayList<>();
        for (int n = startNo; n <= endNo; n++) {
            String candidate = (prefix + n).toUpperCase(Locale.ROOT);
            String padded = (prefix + String.format("%04d", n)).toUpperCase(Locale.ROOT);
            if (!enteredSet.contains(candidate) && !enteredSet.contains(padded)) {
                missing.add(candidate);
            }
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("moduleName", mod);
        res.put("issuedCount", Math.max(0, endNo - startNo + 1));
        res.put("enteredCount", entered.size());
        res.put("missingNumbers", missing);
        res.put("enteredForms", entered);
        return res;
    }
}
