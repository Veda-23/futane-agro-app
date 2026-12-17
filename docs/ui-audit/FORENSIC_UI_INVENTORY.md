# Forensic UI Inventory — Futane Agro ERP

**Audit Date:** 2026-12-17  
**Environment:** UAT (`http://localhost:4300` -> `http://localhost:8081/api`, Angular 17.2.0)  
**Total Components Inventoried:** 41 (`auth`, `layout`, `features`, `shared`)

| # | Module / Screen | Component Path | Type | Inspection Status |
|---|---|---|---|---|
| 1 | Login & MFA | `frontend/src/app/components/features/auth/login/login.component.ts` | Auth | Audited & Verified |
| 2 | Global Header | `frontend/src/app/components/layout/header/header.component.ts` | Layout | Audited (`56px` height, `36x36px` buttons) |
| 3 | Global Sidebar | `frontend/src/app/components/layout/sidebar/sidebar.component.ts` | Layout | Audited (Expanded & Collapsed) |
| 4 | Global Footer | `frontend/src/app/components/layout/footer/footer.component.ts` | Layout | Audited |
| 5 | Dashboard | `frontend/src/app/components/features/dashboard/dashboard.component.ts` | Feature | Audited (`4` KPIs, `98px` uniform) |
| 6 | Daily Production | `frontend/src/app/components/features/production/production.component.ts` | Feature | Audited (`42px` table header) |
| 7 | Monthly Summary | `frontend/src/app/components/features/production/production.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 8 | Inventory | `frontend/src/app/components/features/inventory/inventory.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 9 | Machines | `frontend/src/app/components/features/machines/machines.component.ts` | Feature | Audited (`5` KPIs `84px`, modal `780x531`) |
| 10 | Raw Materials | `frontend/src/app/components/features/raw-materials/raw-materials.component.ts` | Feature | Audited (`9` KPIs `84px`, modal `780x532`) |
| 11 | Vendors | `frontend/src/app/components/features/vendors/vendors.component.ts` | Feature | Audited (`5` KPIs `84px`, modal `780x524`) |
| 12 | Sales | `frontend/src/app/components/features/sales/sales.component.ts` | Feature | Audited (`5` KPIs `84px`, modal `720x607`) |
| 13 | Dispatch | `frontend/src/app/components/features/dispatch/dispatch.component.ts` | Feature | Audited (`5` KPIs `84px`, modal `880x585`) |
| 14 | Transport | `frontend/src/app/components/features/transports/transports.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 15 | Drivers | `frontend/src/app/components/features/drivers/drivers.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 16 | Parties | `frontend/src/app/components/features/party/party.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 17 | Payment Registry | `frontend/src/app/components/features/payments/payments.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 18 | Invoices | `frontend/src/app/components/features/invoices/invoices.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 19 | Billing Hub | `frontend/src/app/components/features/billing-hub/billing-hub.component.ts` | Feature | Audited (`5` KPIs `84px`, A4 doc `33px` header) |
| 20 | Bank Ledger | `frontend/src/app/components/features/bank/bank.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 21 | Expenses | `frontend/src/app/components/features/expenses/expenses.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 22 | Salaries | `frontend/src/app/components/features/salaries/salaries.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 23 | Employees | `frontend/src/app/components/features/employees/employees.component.ts` | Feature | Audited (`5` KPIs `84px`, `42px` header) |
| 24 | Reports & Export | `frontend/src/app/components/features/reports/reports.component.ts` | Feature | Audited & Fixed (All 8 sub-tabs + PDF + Print) |
| 25 | Analytics / BI v2 | `frontend/src/app/components/features/analytics/analytics.component.ts` | Feature | Audited (`5` KPIs `131px`) |
| 26 | Audit Logs | `frontend/src/app/components/features/audit-logs/audit-logs.component.ts` | Feature | Audited (`5` KPIs `132px`, `42px` header) |
| 27 | Problem Reports | `frontend/src/app/components/features/feedback-reports/feedback-reports.component.ts` | Feature | Audited (`4` KPIs `72px`, `42px` header) |
| 28 | Adoption | `frontend/src/app/components/features/adoption/adoption.component.ts` | Feature | Audited (`4` KPIs `72px`, `42px` header) |
| 29 | Settings & Admin | `frontend/src/app/components/features/settings/settings.component.ts` | Feature | Audited (`4` KPIs `72px`) |
| 30–41 | Shared Components | `data-table`, `ai-copilot`, `empty-state`, `filter-bar`, `password-strength`, `qr-code`, `qr-scanner-modal`, `report-problem-modal`, `searchable-select`, `universal-importer`, `global-filter`, `p2p-traceability`, `bi-analytics-v2` | Shared / Feature | Audited (`0` Unicode emojis, `0` console errors) |
