package com.futaneagro.service;

import com.futaneagro.controller.BcpDrController;
import com.futaneagro.controller.EnterpriseController;
import com.futaneagro.entity.FeatureFlag;
import com.futaneagro.entity.PaperFormRegistry;
import com.futaneagro.repository.FeatureFlagRepository;
import com.futaneagro.security.EmergencyReadOnlyFilter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifies Read-Only Emergency Mode, Backfill Mode duplicate guard & reconciliation,
 * and Restore path-traversal blocking.
 */
@SpringBootTest
@ActiveProfiles("lite")
class BcpDrVerificationTest {

    @Autowired private EmergencyModeService emergencyModeService;
    @Autowired private EmergencyReadOnlyFilter emergencyReadOnlyFilter;
    @Autowired private BcpDrController bcpDrController;
    @Autowired private EnterpriseController enterpriseController;
    @Autowired private FeatureFlagRepository featureFlagRepo;

    @Test
    @Transactional
    @WithMockUser(username = "SUPER_ADMIN", roles = {"SUPER_ADMIN"})
    void emergencyReadOnlyMode_blocksWritesAndAllowsReads() throws Exception {
        emergencyModeService.setManualReadOnly(true, "DR Drill Test");
        try {
            // POST write endpoint must be blocked with 503 SYSTEM_READ_ONLY
            MockHttpServletRequest postReq = new MockHttpServletRequest("POST", "/api/sales");
            MockHttpServletResponse postRes = new MockHttpServletResponse();
            emergencyReadOnlyFilter.doFilter(postReq, postRes, new MockFilterChain());
            assertEquals(503, postRes.getStatus());
            assertTrue(postRes.getContentAsString().contains("SYSTEM_READ_ONLY"));

            // GET read/print/export endpoint must pass through
            MockHttpServletRequest getReq = new MockHttpServletRequest("GET", "/api/sales");
            MockHttpServletResponse getRes = new MockHttpServletResponse();
            emergencyReadOnlyFilter.doFilter(getReq, getRes, new MockFilterChain());
            assertEquals(200, getRes.getStatus());
        } finally {
            emergencyModeService.setManualReadOnly(false, "Drill complete");
        }
    }

    @Test
    @Transactional
    @WithMockUser(username = "SUPER_ADMIN", roles = {"SUPER_ADMIN"})
    void backfillMode_blocksDuplicatePaperForms_andReportsMissingNumbers() {
        FeatureFlag f = featureFlagRepo.findByModuleKey(FeatureFlagService.BACKFILL_MODE)
                .orElse(new FeatureFlag(FeatureFlagService.BACKFILL_MODE, "Backfill", "Admin", true, "Backfill", "history"));
        f.setEnabled(true);
        featureFlagRepo.save(f);

        PaperFormRegistry p1 = new PaperFormRegistry();
        p1.setModuleName("PRODUCTION");
        p1.setPaperFormNo("PB-0001");
        p1.setTransactionDate(LocalDate.of(2026, 12, 4));
        bcpDrController.registerPaperForm(p1);

        // Duplicate entry must fail with 409 CONFLICT
        PaperFormRegistry dup = new PaperFormRegistry();
        dup.setModuleName("PRODUCTION");
        dup.setPaperFormNo("PB-0001");
        dup.setTransactionDate(LocalDate.of(2026, 12, 4));
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> bcpDrController.registerPaperForm(dup));
        assertEquals(HttpStatus.CONFLICT, ex.getStatus());

        // Reconciliation for PB-0001..PB-0003 should report PB-2 and PB-3 missing
        Map<String, Object> recon = bcpDrController.reconcilePaperForms("PRODUCTION", "PB-", 1, 3);
        assertEquals(3, recon.get("issuedCount"));
        assertTrue(((java.util.List<?>) recon.get("missingNumbers")).size() >= 2);
    }

    @Test
    @WithMockUser(username = "SUPER_ADMIN", roles = {"SUPER_ADMIN"})
    void restoreEndpoint_blocksPathTraversal() {
        ResponseEntity<?> res = enterpriseController.runRestore(Map.of("filename", "../../etc/passwd.sql"));
        assertEquals(400, res.getStatusCodeValue());
    }
}
