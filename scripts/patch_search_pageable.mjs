import fs from 'fs';

// 1. PartyRepository.java
let ptyRepo = fs.readFileSync('backend/src/main/java/com/futaneagro/repository/PartyRepository.java', 'utf8');
ptyRepo = ptyRepo.replace(
    'java.util.List<Party> searchByName(@org.springframework.data.repository.query.Param("query") String query);',
    'java.util.List<Party> searchByName(@org.springframework.data.repository.query.Param("query") String query, org.springframework.data.domain.Pageable pageable);'
);
fs.writeFileSync('backend/src/main/java/com/futaneagro/repository/PartyRepository.java', ptyRepo);

// 2. InvoiceRepository.java
let invRepo = fs.readFileSync('backend/src/main/java/com/futaneagro/repository/InvoiceRepository.java', 'utf8');
invRepo = invRepo.replace(
    'List<Invoice> searchByInvoiceNo(@org.springframework.data.repository.query.Param("query") String query);',
    'List<Invoice> searchByInvoiceNo(@org.springframework.data.repository.query.Param("query") String query, org.springframework.data.domain.Pageable pageable);'
);
fs.writeFileSync('backend/src/main/java/com/futaneagro/repository/InvoiceRepository.java', invRepo);

// 3. PartyController.java
let ptyCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/PartyController.java', 'utf8');
ptyCtrl = ptyCtrl.replace(
    'return partyRepository.searchByName(query);',
    'return partyRepository.searchByName(query, org.springframework.data.domain.PageRequest.of(0, 50));'
);
fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/PartyController.java', ptyCtrl);

// 4. SalesController.java
let salesCtrl = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', 'utf8');
salesCtrl = salesCtrl.replace(
    'return invoiceRepository.searchByInvoiceNo(query);',
    'return invoiceRepository.searchByInvoiceNo(query, org.springframework.data.domain.PageRequest.of(0, 50));'
);
fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', salesCtrl);

console.log('Successfully updated search endpoints with Pageable limits (max 50)');
