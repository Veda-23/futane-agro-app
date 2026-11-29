import fs from 'fs';

// 1. PartyRepository.java
let partyRepo = fs.readFileSync('backend/src/main/java/com/futaneagro/repository/PartyRepository.java', 'utf8');
if (!partyRepo.includes('searchByName')) {
    partyRepo = partyRepo.replace(
        'Optional<Party> findFirstByPartyName(String partyName);',
        'Optional<Party> findFirstByPartyName(String partyName);\n\n    @org.springframework.data.jpa.repository.Query("SELECT p FROM Party p WHERE LOWER(p.partyName) LIKE LOWER(CONCAT(\'%\', :query, \'%\'))")\n    java.util.List<Party> searchByName(@org.springframework.data.repository.query.Param("query") String query);'
    );
    fs.writeFileSync('backend/src/main/java/com/futaneagro/repository/PartyRepository.java', partyRepo);
    console.log('Updated PartyRepository.java');
}

// 2. InvoiceRepository.java
let invRepo = fs.readFileSync('backend/src/main/java/com/futaneagro/repository/InvoiceRepository.java', 'utf8');
if (!invRepo.includes('searchByInvoiceNo')) {
    invRepo = invRepo.replace(
        'Optional<Invoice> findByInvoiceNo(String invoiceNo);',
        'Optional<Invoice> findByInvoiceNo(String invoiceNo);\n\n    @EntityGraph(attributePaths = {"sale", "sale.party"})\n    @org.springframework.data.jpa.repository.Query("SELECT i FROM Invoice i WHERE LOWER(i.invoiceNo) LIKE LOWER(CONCAT(\'%\', :query, \'%\'))")\n    List<Invoice> searchByInvoiceNo(@org.springframework.data.repository.query.Param("query") String query);'
    );
    fs.writeFileSync('backend/src/main/java/com/futaneagro/repository/InvoiceRepository.java', invRepo);
    console.log('Updated InvoiceRepository.java');
}

// 3. PartyController.java
let partyCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/PartyController.java', 'utf8');
if (!partyCtrl.includes('/parties/search')) {
    const searchEndpoint = `    @GetMapping("/parties/search")
    @Transactional(readOnly = true)
    public List<Party> searchParties(@RequestParam String query) {
        return partyRepository.searchByName(query);
    }

`;
    partyCtrl = partyCtrl.replace('@GetMapping("/parties")', searchEndpoint + '    @GetMapping("/parties")');
    fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/PartyController.java', partyCtrl);
    console.log('Updated PartyController.java');
}

// 4. SalesController.java
let salesCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', 'utf8');
if (!salesCtrl.includes('/invoices/search')) {
    const invSearchEndpoint = `    @GetMapping("/invoices/search")
    @Transactional(readOnly = true)
    public List<Invoice> searchInvoices(@RequestParam String query) {
        return invoiceRepository.searchByInvoiceNo(query);
    }

`;
    salesCtrl = salesCtrl.replace('@GetMapping("/invoices")', invSearchEndpoint + '    @GetMapping("/invoices")');
    fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', salesCtrl);
    console.log('Updated SalesController.java');
}
