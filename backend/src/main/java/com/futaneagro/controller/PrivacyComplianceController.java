package com.futaneagro.controller;

import com.futaneagro.entity.BankProfile;
import com.futaneagro.entity.Employee;
import com.futaneagro.entity.Party;
import com.futaneagro.repository.BankProfileRepository;
import com.futaneagro.repository.EmployeeRepository;
import com.futaneagro.repository.PartyRepository;
import com.futaneagro.service.AuditService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Privacy, Masking, Audited Reveal, and Non-Accounting Data Export/Erasure Controls (Part 5).
 */
@RestController
@RequestMapping("/api/admin/privacy")
public class PrivacyComplianceController {

    @Value("${privacy.aadhaar.encryption.enabled:false}")
    private boolean aadhaarEncryptionEnabled;

    private final EmployeeRepository employeeRepo;
    private final BankProfileRepository bankProfileRepo;
    private final PartyRepository partyRepo;
    private final AuditService auditService;

    public PrivacyComplianceController(EmployeeRepository employeeRepo,
                                     BankProfileRepository bankProfileRepo,
                                     PartyRepository partyRepo,
                                     AuditService auditService) {
        this.employeeRepo = employeeRepo;
        this.bankProfileRepo = bankProfileRepo;
        this.partyRepo = partyRepo;
        this.auditService = auditService;
    }

    @GetMapping("/banks-masked")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT')")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listMaskedBanks() {
        return bankProfileRepo.findAll().stream().map(b -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", b.getId());
            m.put("companyId", b.getCompanyId());
            m.put("bankName", b.getBankName());
            m.put("accountHolderName", b.getAccountHolderName());
            m.put("accountNumberMasked", maskDigits(b.getAccountNumber()));
            m.put("accountType", b.getAccountType());
            return m;
        }).collect(Collectors.toList());
    }

    @PostMapping("/reveal/employee/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> revealEmployeeKyc(@PathVariable String id,
                                                                 @RequestBody Map<String, String> body,
                                                                 Authentication auth) {
        String reason = body != null ? body.getOrDefault("reason", "").trim() : "";
        if (reason.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A reason is required to reveal sensitive KYC/bank data.");
        }
        Employee emp = employeeRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));
        String actor = auth != null ? auth.getName() : "ADMIN";
        auditService.log("SENSITIVE_DATA_REVEAL", "Employee", actor,
                "Revealed Aadhaar/Bank for employee=" + emp.getId() + " reason=" + reason);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", emp.getId());
        res.put("empName", emp.getEmpName());
        res.put("aadhaarNo", emp.getAadhaarNo());
        res.put("bankAccount", emp.getBankAccount());
        return ResponseEntity.ok(res);
    }

    @PostMapping("/reveal/bank/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> revealBankAccount(@PathVariable String id,
                                                                 @RequestBody Map<String, String> body,
                                                                 Authentication auth) {
        String reason = body != null ? body.getOrDefault("reason", "").trim() : "";
        if (reason.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A reason is required to reveal bank account number.");
        }
        BankProfile bank = bankProfileRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bank profile not found"));
        String actor = auth != null ? auth.getName() : "SUPER_ADMIN";
        auditService.log("SENSITIVE_BANK_REVEAL", "BankProfile", actor,
                "Revealed bank account=" + bank.getId() + " reason=" + reason);
        return ResponseEntity.ok(Map.of(
                "id", bank.getId(),
                "bankName", bank.getBankName(),
                "accountNumber", bank.getAccountNumber() != null ? bank.getAccountNumber() : ""
        ));
    }

    @GetMapping("/retention")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> retentionPolicy() {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("aadhaarEncryptionFlag", aadhaarEncryptionEnabled);
        res.put("accountingRecordPolicy", "ARCHIVE_ONLY_NO_DELETE (statutory retention — needs CA confirmation)");
        res.put("nonAccountingErasureSupported", true);
        res.put("legalReviewStatus", "NEEDS_PROFESSIONAL_CONFIRMATION");
        return res;
    }

    @PostMapping("/erase-non-accounting")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Transactional
    public ResponseEntity<Map<String, Object>> eraseNonAccounting(@RequestBody Map<String, String> body,
                                                                  Authentication auth) {
        String type = body.getOrDefault("entityType", "").toUpperCase(Locale.ROOT);
        String id = body.getOrDefault("id", "").trim();
        String reason = body.getOrDefault("reason", "").trim();
        if (id.isEmpty() || reason.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "entityType, id, and reason are required.");
        }
        String actor = auth != null ? auth.getName() : "SUPER_ADMIN";
        List<String> preservedExceptions = List.of(
                "GST Tax Invoices (t_fin_invoice)",
                "Sales Orders (t_sal_sales)",
                "Payment Collections & Bank Ledgers (t_pay_payment_collection, t_fin_transaction)",
                "Salary Disbursement History (t_hr_salary)",
                "Security & Operational Audit Logs (audit_log)"
        );

        if ("EMPLOYEE".equals(type)) {
            Employee emp = employeeRepo.findById(id)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));
            emp.setAddress("REDACTED");
            emp.setAadhaarNo("");
            emp.setBankAccount("");
            emp.setEmpContact("0000000000");
            employeeRepo.save(emp);
            auditService.log("NON_ACCOUNTING_ERASURE", "Employee", actor,
                    "Anonymized non-accounting KYC/contact for employee=" + id + " reason=" + reason);
        } else if ("PARTY".equals(type)) {
            Party party = partyRepo.findById(id)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Party not found"));
            party.setPartyAddress("REDACTED");
            party.setPartyContact("0000000000");
            party.setEmail(null);
            partyRepo.save(party);
            auditService.log("NON_ACCOUNTING_ERASURE", "Party", actor,
                    "Anonymized non-accounting contact/address for party=" + id + " reason=" + reason);
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "entityType must be EMPLOYEE or PARTY");
        }

        return ResponseEntity.ok(Map.of(
                "status", "ERASED_NON_ACCOUNTING",
                "entityType", type,
                "id", id,
                "preservedStatutoryExceptions", preservedExceptions
        ));
    }

    private static String maskDigits(String raw) {
        if (raw == null || raw.length() < 4) return "XXXX";
        return "XXXXXX" + raw.substring(raw.length() - 4);
    }
}
