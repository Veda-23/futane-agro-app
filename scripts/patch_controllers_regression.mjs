import fs from 'fs';

// 1. Update SalesController.java
let salesCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', 'utf8');

// Ensure CacheEvict import is present
if (!salesCtrl.includes('org.springframework.cache.annotation.CacheEvict')) {
    salesCtrl = salesCtrl.replace(
        'import org.springframework.web.bind.annotation.*;',
        'import org.springframework.cache.annotation.CacheEvict;\nimport org.springframework.web.bind.annotation.*;'
    );
}

// Update getAllSales
const oldGetAllSales = `    @GetMapping("/sales")
    @Transactional(readOnly = true)
    public List<Sales> getAllSales(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate lastDate,
            @RequestParam(required = false) String lastId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size,
            javax.servlet.http.HttpServletResponse response) {
        int clampedSize = Math.min(Math.max(size, 1), 100);
        if (lastDate != null || lastId != null) {
            List<Sales> keyset = salesRepository.findKeysetPage(lastDate, lastId, org.springframework.data.domain.PageRequest.of(0, clampedSize));
            response.setHeader("X-Page-Size", String.valueOf(keyset.size()));
            return keyset;
        }
        org.springframework.data.domain.Page<Sales> paged = salesRepository.findAll(org.springframework.data.domain.PageRequest.of(page, clampedSize));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

const newGetAllSales = `    @GetMapping("/sales")
    @Transactional(readOnly = true)
    public List<Sales> getAllSales(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate lastDate,
            @RequestParam(required = false) String lastId,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(defaultValue = "false") boolean all,
            javax.servlet.http.HttpServletResponse response) {
        if (all || (page == null && size == null && lastDate == null && lastId == null)) {
            List<Sales> allSales = salesRepository.findAll();
            response.setHeader("X-Total-Count", String.valueOf(allSales.size()));
            return allSales;
        }
        int pageNum = (page != null) ? page : 0;
        int pageSize = (size != null) ? Math.min(Math.max(size, 1), 100) : 100;
        if (lastDate != null || lastId != null) {
            List<Sales> keyset = salesRepository.findKeysetPage(lastDate, lastId, org.springframework.data.domain.PageRequest.of(0, pageSize));
            response.setHeader("X-Page-Size", String.valueOf(keyset.size()));
            return keyset;
        }
        org.springframework.data.domain.Page<Sales> paged = salesRepository.findAll(org.springframework.data.domain.PageRequest.of(pageNum, pageSize));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

salesCtrl = salesCtrl.replace(oldGetAllSales, newGetAllSales);

// Update getAllPayments
const oldGetAllPayments = `    @GetMapping("/payments")
    @Transactional(readOnly = true)
    public List<PaymentCollection> getAllPayments(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate lastDate,
            @RequestParam(required = false) String lastId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size,
            javax.servlet.http.HttpServletResponse response) {
        int clampedSize = Math.min(Math.max(size, 1), 100);
        if (lastDate != null || lastId != null) {
            List<PaymentCollection> keyset = paymentCollectionRepository.findKeysetPage(lastDate, lastId, org.springframework.data.domain.PageRequest.of(0, clampedSize));
            response.setHeader("X-Page-Size", String.valueOf(keyset.size()));
            return keyset;
        }
        org.springframework.data.domain.Page<PaymentCollection> paged = paymentCollectionRepository.findAll(org.springframework.data.domain.PageRequest.of(page, clampedSize));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

const newGetAllPayments = `    @GetMapping("/payments")
    @Transactional(readOnly = true)
    public List<PaymentCollection> getAllPayments(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate lastDate,
            @RequestParam(required = false) String lastId,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(defaultValue = "false") boolean all,
            javax.servlet.http.HttpServletResponse response) {
        if (all || (page == null && size == null && lastDate == null && lastId == null)) {
            List<PaymentCollection> allPayments = paymentCollectionRepository.findAll();
            response.setHeader("X-Total-Count", String.valueOf(allPayments.size()));
            return allPayments;
        }
        int pageNum = (page != null) ? page : 0;
        int pageSize = (size != null) ? Math.min(Math.max(size, 1), 100) : 100;
        if (lastDate != null || lastId != null) {
            List<PaymentCollection> keyset = paymentCollectionRepository.findKeysetPage(lastDate, lastId, org.springframework.data.domain.PageRequest.of(0, pageSize));
            response.setHeader("X-Page-Size", String.valueOf(keyset.size()));
            return keyset;
        }
        org.springframework.data.domain.Page<PaymentCollection> paged = paymentCollectionRepository.findAll(org.springframework.data.domain.PageRequest.of(pageNum, pageSize));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

salesCtrl = salesCtrl.replace(oldGetAllPayments, newGetAllPayments);

// Update getAllInvoices
const oldGetAllInvoices = `    @GetMapping("/invoices")
    @Transactional(readOnly = true)
    public List<Invoice> getAllInvoices(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size,
            javax.servlet.http.HttpServletResponse response) {
        int clampedSize = Math.min(Math.max(size, 1), 100);
        org.springframework.data.domain.Page<Invoice> paged = invoiceRepository.findAll(org.springframework.data.domain.PageRequest.of(page, clampedSize));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

const newGetAllInvoices = `    @GetMapping("/invoices")
    @Transactional(readOnly = true)
    public List<Invoice> getAllInvoices(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(defaultValue = "false") boolean all,
            javax.servlet.http.HttpServletResponse response) {
        if (all || (page == null && size == null)) {
            List<Invoice> allInvoices = invoiceRepository.findAll();
            response.setHeader("X-Total-Count", String.valueOf(allInvoices.size()));
            return allInvoices;
        }
        int pageNum = (page != null) ? page : 0;
        int pageSize = (size != null) ? Math.min(Math.max(size, 1), 100) : 100;
        org.springframework.data.domain.Page<Invoice> paged = invoiceRepository.findAll(org.springframework.data.domain.PageRequest.of(pageNum, pageSize));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

salesCtrl = salesCtrl.replace(oldGetAllInvoices, newGetAllInvoices);

// Add CacheEvict to mutating endpoints
salesCtrl = salesCtrl.replace(
    '@PostMapping("/sales")',
    '@PostMapping("/sales")\n    @CacheEvict(value = {"dashboard_stats", "dashboard_charts"}, allEntries = true)'
);
salesCtrl = salesCtrl.replace(
    '@PutMapping("/sales/{id}")',
    '@PutMapping("/sales/{id}")\n    @CacheEvict(value = {"dashboard_stats", "dashboard_charts"}, allEntries = true)'
);
salesCtrl = salesCtrl.replace(
    '@DeleteMapping("/sales/{id}")',
    '@DeleteMapping("/sales/{id}")\n    @CacheEvict(value = {"dashboard_stats", "dashboard_charts"}, allEntries = true)'
);
salesCtrl = salesCtrl.replace(
    '@PostMapping("/payments")',
    '@PostMapping("/payments")\n    @CacheEvict(value = {"dashboard_stats", "dashboard_charts"}, allEntries = true)'
);
salesCtrl = salesCtrl.replace(
    '@PutMapping("/payments/{id}")',
    '@PutMapping("/payments/{id}")\n    @CacheEvict(value = {"dashboard_stats", "dashboard_charts"}, allEntries = true)'
);
salesCtrl = salesCtrl.replace(
    '@DeleteMapping("/payments/{id}")',
    '@DeleteMapping("/payments/{id}")\n    @CacheEvict(value = {"dashboard_stats", "dashboard_charts"}, allEntries = true)'
);

fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', salesCtrl);
console.log('Updated SalesController.java');

// 2. Update DashboardController.java cache keys
let dashCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/DashboardController.java', 'utf8');
dashCtrl = dashCtrl.replace(
    '@Cacheable("dashboard_stats")',
    '@Cacheable(value = "dashboard_stats", key = "T(java.util.Objects).hash(#root.methodName, #root.targetClass, (authentication != null ? authentication.name : \'anon\'))")'
);
dashCtrl = dashCtrl.replace(
    '@Cacheable("dashboard_charts")',
    '@Cacheable(value = "dashboard_charts", key = "T(java.util.Objects).hash(#root.methodName, #root.targetClass, (authentication != null ? authentication.name : \'anon\'))")'
);
fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/DashboardController.java', dashCtrl);
console.log('Updated DashboardController.java');

// 3. Update AuditLogController.java
let auditCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/AuditLogController.java', 'utf8');
const oldAuditGetAll = `    @GetMapping
    public List<AuditLog> getAllAuditLogs(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) java.time.LocalDateTime lastTimestamp,
            @RequestParam(required = false) String lastId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size,
            javax.servlet.http.HttpServletResponse response) {
        int clampedSize = Math.min(Math.max(size, 1), 100);
        if (lastTimestamp != null || lastId != null) {
            List<AuditLog> keyset = auditLogRepository.findKeysetPage(lastTimestamp, lastId, org.springframework.data.domain.PageRequest.of(0, clampedSize));
            response.setHeader("X-Page-Size", String.valueOf(keyset.size()));
            return keyset;
        }
        org.springframework.data.domain.Page<AuditLog> paged = auditLogRepository.findAll(
                org.springframework.data.domain.PageRequest.of(page, clampedSize, org.springframework.data.domain.Sort.by("timestamp").descending()));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

const newAuditGetAll = `    @GetMapping
    public List<AuditLog> getAllAuditLogs(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) java.time.LocalDateTime lastTimestamp,
            @RequestParam(required = false) String lastId,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(defaultValue = "false") boolean all,
            javax.servlet.http.HttpServletResponse response) {
        if (all) {
            List<AuditLog> allLogs = auditLogRepository.findAll();
            response.setHeader("X-Total-Count", String.valueOf(allLogs.size()));
            return allLogs;
        }
        int pageNum = (page != null) ? page : 0;
        int pageSize = (size != null) ? Math.min(Math.max(size, 1), 100) : 100;
        if (lastTimestamp != null || lastId != null) {
            List<AuditLog> keyset = auditLogRepository.findKeysetPage(lastTimestamp, lastId, org.springframework.data.domain.PageRequest.of(0, pageSize));
            response.setHeader("X-Page-Size", String.valueOf(keyset.size()));
            return keyset;
        }
        org.springframework.data.domain.Page<AuditLog> paged = auditLogRepository.findAll(
                org.springframework.data.domain.PageRequest.of(pageNum, pageSize, org.springframework.data.domain.Sort.by("timestamp").descending()));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

auditCtrl = auditCtrl.replace(oldAuditGetAll, newAuditGetAll);
fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/AuditLogController.java', auditCtrl);
console.log('Updated AuditLogController.java');

// 4. Update EnterpriseController.java for bank-transactions
let entCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/EnterpriseController.java', 'utf8');
const oldBankGetAll = `    @GetMapping("/bank-transactions")
    @Transactional(readOnly = true)
    public List<BankTransaction> getAllTransactions(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate lastDate,
            @RequestParam(required = false) String lastId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size,
            javax.servlet.http.HttpServletResponse response) {
        int clampedSize = Math.min(Math.max(size, 1), 100);
        if (lastDate != null || lastId != null) {
            List<BankTransaction> keyset = bankRepo.findKeysetPage(lastDate, lastId, org.springframework.data.domain.PageRequest.of(0, clampedSize));
            response.setHeader("X-Page-Size", String.valueOf(keyset.size()));
            return keyset;
        }
        org.springframework.data.domain.Page<BankTransaction> paged = bankRepo.findAll(
                org.springframework.data.domain.PageRequest.of(page, clampedSize, org.springframework.data.domain.Sort.by("date").descending()));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

const newBankGetAll = `    @GetMapping("/bank-transactions")
    @Transactional(readOnly = true)
    public List<BankTransaction> getAllTransactions(
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate lastDate,
            @RequestParam(required = false) String lastId,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(defaultValue = "false") boolean all,
            javax.servlet.http.HttpServletResponse response) {
        if (all || (page == null && size == null && lastDate == null && lastId == null)) {
            List<BankTransaction> allTxns = bankRepo.findAll();
            response.setHeader("X-Total-Count", String.valueOf(allTxns.size()));
            return allTxns;
        }
        int pageNum = (page != null) ? page : 0;
        int pageSize = (size != null) ? Math.min(Math.max(size, 1), 100) : 100;
        if (lastDate != null || lastId != null) {
            List<BankTransaction> keyset = bankRepo.findKeysetPage(lastDate, lastId, org.springframework.data.domain.PageRequest.of(0, pageSize));
            response.setHeader("X-Page-Size", String.valueOf(keyset.size()));
            return keyset;
        }
        org.springframework.data.domain.Page<BankTransaction> paged = bankRepo.findAll(
                org.springframework.data.domain.PageRequest.of(pageNum, pageSize, org.springframework.data.domain.Sort.by("date").descending()));
        response.setHeader("X-Total-Count", String.valueOf(paged.getTotalElements()));
        response.setHeader("X-Total-Pages", String.valueOf(paged.getTotalPages()));
        return paged.getContent();
    }`;

entCtrl = entCtrl.replace(oldBankGetAll, newBankGetAll);
fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/EnterpriseController.java', entCtrl);
console.log('Updated EnterpriseController.java');
