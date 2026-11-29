import fs from 'fs';

let content = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', 'utf8');

// Replace exportSalesExcel
const oldExcel = `        List<Sales> sales = salesRepository.findAll();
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
        }`;

const newExcel = `        String[] headers = {"Sale ID", "Date", "Party", "Crate Type", "Material", "Quantity", "Rate", "Total Amount", "Paid", "Remaining"};
        List<List<Object>> rows = new java.util.ArrayList<>();
        int page = 0;
        int batchSize = 500;
        org.springframework.data.domain.Page<Sales> paged;
        do {
            paged = salesRepository.findAll(org.springframework.data.domain.PageRequest.of(page, batchSize));
            for (Sales s : paged.getContent()) {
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
            page++;
        } while (paged.hasNext() && rows.size() < 5000);`;

content = content.replace(oldExcel, newExcel);
fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/SalesController.java', content);
console.log('Updated SalesController export to batched chunks');
