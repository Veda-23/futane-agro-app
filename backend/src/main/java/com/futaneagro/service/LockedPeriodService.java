package com.futaneagro.service;

import com.futaneagro.entity.LockedPeriod;
import com.futaneagro.repository.LockedPeriodRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;

/**
 * Period locking service (behind feature.locked_periods.enabled, default off).
 */
@Service
public class LockedPeriodService {

    @Value("${feature.locked_periods.enabled:false}")
    private boolean lockedPeriodsEnabled;

    private final LockedPeriodRepository repository;
    private final AuditService auditService;

    public LockedPeriodService(LockedPeriodRepository repository, AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    public boolean isFeatureEnabled() {
        return lockedPeriodsEnabled;
    }

    @Transactional(readOnly = true)
    public List<LockedPeriod> listAll() {
        return repository.findAllByOrderByStartDateDesc();
    }

    @Transactional(readOnly = true)
    public void assertPeriodOpen(String moduleName, LocalDate recordDate) {
        if (!lockedPeriodsEnabled || recordDate == null) return;
        List<LockedPeriod> locks = repository.findActiveLocks(moduleName, recordDate);
        if (!locks.isEmpty()) {
            LockedPeriod lp = locks.get(0);
            throw new ResponseStatusException(
                    HttpStatus.LOCKED,
                    "Period '" + lp.getPeriodName() + "' is closed for " + moduleName + ". Ask a Super Admin to reopen with a reason."
            );
        }
    }

    @Transactional
    public LockedPeriod closePeriod(String periodName, String moduleName, LocalDate startDate, LocalDate endDate, String actor) {
        if (startDate == null || endDate == null || endDate.isBefore(startDate)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid period date range");
        }
        LockedPeriod lp = new LockedPeriod();
        lp.setPeriodName(periodName);
        lp.setModuleName(moduleName == null || moduleName.isBlank() ? "ALL" : moduleName.trim().toLowerCase());
        lp.setStartDate(startDate);
        lp.setEndDate(endDate);
        lp.setStatus("CLOSED");
        lp.setClosedBy(actor);
        lp.setClosedAt(OffsetDateTime.now(ZoneOffset.UTC));
        LockedPeriod saved = repository.save(lp);
        auditService.log("PERIOD_CLOSED", "LockedPeriod", actor,
                "Closed " + saved.getPeriodName() + " (" + saved.getModuleName() + ": " + startDate + " to " + endDate + ")");
        return saved;
    }

    @Transactional
    public LockedPeriod reopenPeriod(Long id, String reason, String actor) {
        if (reason == null || reason.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A reopen reason is required.");
        }
        LockedPeriod lp = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Locked period not found"));
        lp.setStatus("REOPENED");
        lp.setReopenReason(reason.trim());
        lp.setReopenedBy(actor);
        lp.setReopenedAt(OffsetDateTime.now(ZoneOffset.UTC));
        LockedPeriod saved = repository.save(lp);
        auditService.log("PERIOD_REOPENED", "LockedPeriod", actor,
                "Reopened " + saved.getPeriodName() + " (" + saved.getModuleName() + ") reason=" + reason.trim());
        return saved;
    }
}
