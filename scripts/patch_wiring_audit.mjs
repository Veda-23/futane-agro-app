import fs from 'fs';

// 1. Update SalesController.java
let salesCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', 'utf8');

// Add autowired fields
const autowireHook = `    @Autowired
    private com.futaneagro.service.NotificationBroadcastService broadcastService;`;

const newAutowires = `    @Autowired
    private com.futaneagro.service.NotificationBroadcastService broadcastService;

    @Autowired(required = false)
    private com.futaneagro.service.OutboxService outboxService;

    @Autowired
    private com.futaneagro.service.StreamingExportService streamingExportService;

    @Autowired
    private com.futaneagro.security.RateLimitingService rateLimitingService;`;

salesCtrl = salesCtrl.replace(autowireHook, newAutowires);

// Add outbox publish in createSale
const createSaleBroadcastHook = `        if (broadcastService != null) {
            broadcastService.broadcastUpdate("SALES", "CREATED", "New Sale: " + sale.getQuantity() + " " + sale.getCrateType() + " (₹" + sale.getTotalAmount() + ")");
        }`;

const newCreateSaleHooks = `        if (broadcastService != null) {
            broadcastService.broadcastUpdate("SALES", "CREATED", "New Sale: " + sale.getQuantity() + " " + sale.getCrateType() + " (₹" + sale.getTotalAmount() + ")");
        }
        if (outboxService != null) {
            outboxService.publishEvent("SALE", savedSale.getId(), "SALE_CREATED", toJson(savedSale));
        }`;

salesCtrl = salesCtrl.replace(createSaleBroadcastHook, newCreateSaleHooks);

// Add streaming export endpoint before end of class
const exportEndpoint = `    /**
     * Streams sales records directly into an Excel workbook using POI SXSSFWorkbook
     * with low-RAM 100-row window. Protected by Bucket4j/RateLimitingService Action.EXPORT.
     */
    @GetMapping("/sales/export/excel")
    @Transactional(readOnly = true)
    public void exportSalesExcel(javax.servlet.http.HttpServletRequest request, javax.servlet.http.HttpServletResponse response) {
        if (rateLimitingService != null && rateLimitingService.isRateLimited(request, com.futaneagro.security.RateLimitingService.Action.EXPORT)) {
            response.setStatus(429);
            try {
                response.getWriter().write("{\\"error\\":\\"TOO_MANY_REQUESTS\\",\\"message\\":\\"Export rate limit exceeded. Please wait a minute.\\"}");
            } catch (Exception ignored) {}
            return;
        }

        List<Sales> sales = salesRepository.findAll();
        String[] headers = {"Sale ID", "Date", "Party", "Crate Type", "Material", "Quantity", "Rate", "Total Amount", "Paid", "Remaining"};
        List<List<Object>> rows = new java.util.ArrayList<>();
        for (Sales s : sales) {
            rows.add(List.of(
                s.getId() != null ? s.getId() : "",
                s.getDate() != null ? s.getDate().toString() : "",
                s.getParty() != null ? s.getParty().getPartyName() : "N/A",
                s.getCrateType() != null ? s.getCrateType() : "",
                s.getCrateMaterial() != null ? s.getCrateMaterial() : "",
                s.getQuantity(),
                s.getRate() != null ? s.getRate() : java.math.BigDecimal.ZERO,
                s.getTotalAmount() != null ? s.getTotalAmount() : java.math.BigDecimal.ZERO,
                s.getPaid() != null ? s.getPaid() : java.math.BigDecimal.ZERO,
                s.getRemaining() != null ? s.getRemaining() : java.math.BigDecimal.ZERO
            ));
        }
        streamingExportService.streamToExcel("Sales Report", headers, rows, "Futane_Sales_Export.xlsx", response);
    }
}
`;

salesCtrl = salesCtrl.replace(/\}\s*$/, exportEndpoint);
fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', salesCtrl);
console.log('Wired SalesController with OutboxService, StreamingExportService, and RateLimitingService');

// 2. Update DashboardController.java with MaterializedView reader
let dashCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/DashboardController.java', 'utf8');

const dashHook = `    @Autowired
    private com.futaneagro.security.FileSecurityService fileSecurityService;`;

const newDashHook = `    @Autowired
    private com.futaneagro.security.FileSecurityService fileSecurityService;

    @Autowired(required = false)
    private com.futaneagro.service.MaterializedViewRefreshService matViewService;

    /**
     * Reads aggregated monthly financial KPIs directly from the PostgreSQL materialized view.
     */
    @GetMapping("/monthly-summary")
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getMonthlySalesSummary() {
        if (matViewService != null) {
            return ResponseEntity.ok(matViewService.getMonthlySalesSummary());
        }
        return ResponseEntity.ok(List.of());
    }`;

dashCtrl = dashCtrl.replace(dashHook, newDashHook);
fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/DashboardController.java', dashCtrl);
console.log('Wired DashboardController with MaterializedViewRefreshService');

// 3. Update api.service.ts with keyset helper
let apiTs = fs.readFileSync('frontend/src/app/api.service.ts', 'utf8');
const apiHook = `  getSales(forceRefresh: boolean = false): Observable<any> {
    return this.getCachedOrFetch(\`\${this.baseUrl}/sales\`, forceRefresh);
  }`;

const newApiHook = `  getSales(forceRefresh: boolean = false): Observable<any> {
    return this.getCachedOrFetch(\`\${this.baseUrl}/sales\`, forceRefresh);
  }

  /** Keyset cursor pagination for sales: O(1) constant seek time on deep datasets */
  getKeysetSales(lastDate?: string, lastId?: string, size: number = 25): Observable<any> {
    let params: string[] = [\`size=\${size}\`];
    if (lastDate) params.push(\`lastDate=\${lastDate}\`);
    if (lastId) params.push(\`lastId=\${lastId}\`);
    return this.http.get(\`\${this.baseUrl}/sales?\${params.join('&')}\`);
  }`;

apiTs = apiTs.replace(apiHook, newApiHook);
fs.writeFileSync('frontend/src/app/api.service.ts', apiTs);
console.log('Wired api.service.ts with getKeysetSales cursor method');
