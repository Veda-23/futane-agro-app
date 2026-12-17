# Button Functional Test Matrix — Futane Agro ERP

**Verification Method:** Playwright automated navigation, header/modal triggers, and PDF/Print export execution on `http://localhost:4300`.

| Module | Control / Button | Expected Action | Observed Result | Pass/Fail |
|---|---|---|---|---|
| Global Header | `Toggle Theme (Light / Dark)` | Toggles dark/light CSS tokens | `darkActive: true` verified | **PASS** |
| Global Header | `Active Language` (`EN` -> `MR` -> `HI` -> `EN`) | Switches UI translations without horizontal overflow | `MR: true, HI: true, EN: true` (no overflow) | **PASS** |
| Reports & Export | All 8 Sub-tab Pills (`Daily Production` .. `Logistics`) | Switches active dataset & updates table/KPIs | `307, 7, 100, 62, 27, 173, 133, 75` records loaded | **PASS** |
| Reports & Export | `PDF` (`Download PDF Statement`) | Generates & downloads multi-page vector PDF via `jsPDF` | All 8 sub-tabs downloaded valid `.pdf` files | **PASS** |
| Reports & Export | `Print` (`Print Document`) | Opens print view with full dataset & `680px` A4 fit | All 8 sub-tabs measured `width: 680`, `left: 0` | **PASS** |
| Machines | `Register Factory Machine` | Opens Add Machine modal (`780x531`, fits viewport) & closes on `Esc` | Opened & closed cleanly | **PASS** |
| Raw Materials | `Log Procurement Batch` | Opens Procurement modal (`780x532`, fits viewport) & closes on `Esc` | Opened & closed cleanly | **PASS** |
| Vendors | `Register Supplier` | Opens Supplier modal (`780x524`, fits viewport) & closes on `Esc` | Opened & closed cleanly | **PASS** |
| Sales | `New Sales Order` | Opens Sales Order modal (`720x607`, fits viewport) & closes on `Esc` | Opened & closed cleanly | **PASS** |
| Dispatch | `Create Manifest` | Opens Manifest modal (`880x585`, fits viewport) & closes on `Esc` | Opened & closed cleanly | **PASS** |
