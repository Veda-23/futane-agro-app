package com.futaneagro.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * <h3>Diagnostic Seeder Service</h3>
 * <p>
 * Strictly enabled only under the {@code "diag"} profile.
 * Executes set-based PostgreSQL SQL generation to ingest:
 * <ul>
 *   <li>~5,000 Parties</li>
 *   <li>~5,000 Vendors</li>
 *   <li>~5,000 Employees</li>
 *   <li>~50,000 Sales Orders</li>
 *   <li>~50,000 Invoices</li>
 *   <li>~100,000 Payments</li>
 *   <li>~1,000,000 Audit Logs</li>
 * </ul>
 * Guaranteed idempotent and crash-resilient.
 * </p>
 */
@Service
@Profile("diag")
public class DiagSeedService {

    private static final Logger log = LoggerFactory.getLogger(DiagSeedService.class);

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public Map<String, Object> runDiagSeed() {
        long start = System.currentTimeMillis();
        log.info("🚀 [DiagSeedService] Executing high-volume synthetic dataset generation under 'diag' profile...");

        String sqlPath = "scripts/seed/seed-diag-data.sql";
        try {
            java.io.File file = new java.io.File(sqlPath);
            String sql;
            if (file.exists()) {
                sql = java.nio.file.Files.readString(file.toPath(), StandardCharsets.UTF_8);
            } else {
                ClassPathResource resource = new ClassPathResource("seed-diag-data.sql");
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
                    sql = reader.lines().collect(Collectors.joining("\n"));
                }
            }

            jdbcTemplate.execute(sql);

            // Fetch record counts
            Integer parties = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM t_crm_party WHERE id LIKE 'diag-pty-%'", Integer.class);
            Integer vendors = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM t_crm_vendor WHERE id LIKE 'diag-vnd-%'", Integer.class);
            Integer employees = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM t_hr_employee WHERE id LIKE 'diag-emp-%'", Integer.class);
            Integer sales = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM t_sal_sales WHERE id LIKE 'diag-sal-%'", Integer.class);
            Integer invoices = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM t_fin_invoice WHERE id LIKE 'diag-inv-%'", Integer.class);
            Integer payments = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM t_fin_payment WHERE id LIKE 'diag-pay-%'", Integer.class);
            Integer auditLogs = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM audit_log WHERE id LIKE 'diag-aud-%'", Integer.class);

            long elapsed = System.currentTimeMillis() - start;
            log.info("✅ [DiagSeedService] High-volume synthetic seeding completed in {} ms.", elapsed);

            Map<String, Object> result = new HashMap<>();
            result.put("status", "SUCCESS");
            result.put("elapsedMs", elapsed);
            result.put("parties", parties);
            result.put("vendors", vendors);
            result.put("employees", employees);
            result.put("sales", sales);
            result.put("invoices", invoices);
            result.put("payments", payments);
            result.put("auditLogs", auditLogs);
            return result;
        } catch (Exception e) {
            log.error("❌ [DiagSeedService] Seeding failed: {}", e.getMessage(), e);
            throw new RuntimeException("Diag seeding failed: " + e.getMessage(), e);
        }
    }
}
