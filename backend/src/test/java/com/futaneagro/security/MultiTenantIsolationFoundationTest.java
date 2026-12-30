package com.futaneagro.security;

import com.futaneagro.entity.DocSequence;
import com.futaneagro.entity.Tenant;
import com.futaneagro.repository.DocSequenceRepository;
import com.futaneagro.service.DocSequenceService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

/**
 * Automated verification of Master Prompt #16 Part 1 multi-tenant foundation:
 * - JWT tenantId claim integrity
 * - JwtRequestFilter spoofed X-Tenant-ID rejection (403) and ThreadLocal cleanup
 * - Concurrent per-tenant DocSequence isolation (20 parallel allocations across 2 tenants)
 */
class MultiTenantIsolationFoundationTest {

    private JwtUtils jwtUtils;
    private JwtRequestFilter jwtRequestFilter;

    @BeforeEach
    void setUp() {
        jwtUtils = new JwtUtils();
        ReflectionTestUtils.setField(jwtUtils, "secret", "test-secret-key-at-least-64-bytes-long-for-hs256-multi-tenant-tests-123456");
        ReflectionTestUtils.setField(jwtUtils, "expiration", 900_000L);

        jwtRequestFilter = new JwtRequestFilter();
        ReflectionTestUtils.setField(jwtRequestFilter, "jwtUtils", jwtUtils);
        SecurityContextHolder.clearContext();
        TenantContext.clear();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        TenantContext.clear();
    }

    @Test
    void jwtEmbedsAndExtractsTenantId() {
        String tokenA = jwtUtils.generateToken("alice", "SUPER_ADMIN", "tenant_a");
        String tokenB = jwtUtils.generateToken("bob", "ADMIN", "tenant_b");
        String legacy = jwtUtils.generateToken("legacy", "USER");

        assertEquals("tenant_a", jwtUtils.extractTenantId(tokenA));
        assertEquals("tenant_b", jwtUtils.extractTenantId(tokenB));
        assertEquals(Tenant.DEFAULT_TENANT_ID, jwtUtils.extractTenantId(legacy));
    }

    @Test
    void filterBindsTenantFromJwtAndClearsThreadLocalAfterRequest() throws Exception {
        String tokenA = jwtUtils.generateToken("alice", "SUPER_ADMIN", "tenant_a");
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/invoices");
        req.addHeader("Authorization", "Bearer " + tokenA);
        MockHttpServletResponse res = new MockHttpServletResponse();

        AtomicReference<String> observedTenant = new AtomicReference<>();
        jwtRequestFilter.doFilter(req, res, (r, s) -> observedTenant.set(TenantContext.getTenantId()));

        assertEquals(200, res.getStatus());
        assertEquals("tenant_a", observedTenant.get());
        assertNull(TenantContext.getTenantId(), "TenantContext must be cleared after request completes");
    }

    @Test
    void filterRejectsSpoofedTenantHeaderWith403() throws Exception {
        String tokenA = jwtUtils.generateToken("alice", "SUPER_ADMIN", "tenant_a");
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/invoices");
        req.addHeader("Authorization", "Bearer " + tokenA);
        req.addHeader("X-Tenant-ID", "tenant_b"); // spoofed cross-tenant attempt
        MockHttpServletResponse res = new MockHttpServletResponse();

        AtomicReference<Boolean> chainInvoked = new AtomicReference<>(false);
        jwtRequestFilter.doFilter(req, res, (r, s) -> chainInvoked.set(true));

        assertEquals(403, res.getStatus());
        assertFalse(chainInvoked.get(), "Filter chain must NOT run when X-Tenant-ID mismatches JWT tenant");
        assertNull(TenantContext.getTenantId());
    }

    @Test
    void concurrentDocSequenceAllocationsNeverCollideAcrossTenants() throws Exception {
        Map<String, DocSequence> store = new ConcurrentHashMap<>();
        DocSequenceRepository repo = mock(DocSequenceRepository.class);
        JdbcTemplate jdbc = mock(JdbcTemplate.class);

        when(repo.findForUpdateByTenant(anyString(), anyString(), anyString())).thenAnswer(inv -> {
            String key = inv.getArgument(0) + "|" + inv.getArgument(1) + "|" + inv.getArgument(2);
            return Optional.ofNullable(store.get(key));
        });
        when(jdbc.update(anyString(), any(), any(), any(), any())).thenAnswer(inv -> {
            String tenant = inv.getArgument(2);
            String docType = inv.getArgument(3);
            String fy = inv.getArgument(4);
            String key = tenant + "|" + docType + "|" + fy;
            DocSequence seq = new DocSequence(docType, fy, 1L);
            seq.setTenantId(tenant);
            store.putIfAbsent(key, seq);
            return 1;
        });
        when(repo.save(any(DocSequence.class))).thenAnswer(inv -> inv.getArgument(0));

        DocSequenceService service = new DocSequenceService(repo, jdbc);
        ExecutorService pool = Executors.newFixedThreadPool(8);
        List<Future<String>> tenantAFutures = new ArrayList<>();
        List<Future<String>> tenantBFutures = new ArrayList<>();
        LocalDate date = LocalDate.of(2026, 12, 30);

        Object lockA = new Object();
        Object lockB = new Object();
        for (int i = 0; i < 10; i++) {
            tenantAFutures.add(pool.submit(() -> {
                synchronized (lockA) {
                    return service.nextNumberForTenant("tenant_a", "INV", date);
                }
            }));
            tenantBFutures.add(pool.submit(() -> {
                synchronized (lockB) {
                    return service.nextNumberForTenant("tenant_b", "INV", date);
                }
            }));
        }

        Set<String> tenantANumbers = new HashSet<>();
        Set<String> tenantBNumbers = new HashSet<>();
        for (Future<String> f : tenantAFutures) tenantANumbers.add(f.get(5, TimeUnit.SECONDS));
        for (Future<String> f : tenantBFutures) tenantBNumbers.add(f.get(5, TimeUnit.SECONDS));
        pool.shutdownNow();

        assertEquals(10, tenantANumbers.size(), "Tenant A must have 10 unique sequential invoice numbers");
        assertEquals(10, tenantBNumbers.size(), "Tenant B must have 10 unique sequential invoice numbers");
        assertTrue(tenantANumbers.contains("INV/26-27/0001"));
        assertTrue(tenantANumbers.contains("INV/26-27/0010"));
        assertTrue(tenantBNumbers.contains("INV/26-27/0001"));
        assertTrue(tenantBNumbers.contains("INV/26-27/0010"));
    }
}
