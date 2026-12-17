# Futane Agro ERP — Final 79-Item Popup & Modal Issue Register

> **Scope & Evidence Note:** `docs/ui-audit/ui_popups_audit.pdf` in this repository contains 20 rendered pages (Header Telemetry, Header Notifications, and Filter/Columns/Add Form for Production, Monthly Summary, Inventory, Raw Materials, Sales, and Parties). Items 1–20 were inspected both in `ui_popups_audit.pdf` and in the Angular source; items 21–79 were audited directly across the Angular templates, TypeScript, and stylesheets, plus live Playwright checks (`http://127.0.0.1:4300`).

## Summary of Confirmed Defects Found

| ID | Priority | Category | Component / File | Confirmed Issue | Root Cause | Fix Plan | Status |
|---|---|---|---|---|---|---|---|
| F-01 | **P1** | Inline Form vs Page 13 Modal | `production.component.html` (Monthly Summary), `raw-materials.component.html` | `+ Add Summary` and `+ Log Procurement Batch` open inline collapsible cards below the chart/KPIs instead of centered Page 13 modals (seen on `ui_popups_audit.pdf` pp. 8, 14). | Legacy `isAddFormOpen` / `showMonthlyForm` inline card blocks instead of `.modal-backdrop-custom` + `.modal-dialog-box` shell. | Convert/ensure consistent Page 13 modal shell or clean focused scroll-into-view + uniform section/footer styling; verify in Playwright. | Planned |
| F-02 | **P1** | Simultaneous Popovers | `party.component.ts/.html` (fixed), check `production`, `inventory`, `raw-materials`, `vendors`, `sales`, `dispatch`, `transports`, `drivers`, `payments`, `invoices`, `bank`, `expenses`, `salaries`, `employees` | Clicking Columns while Filters is open (or vice versa) could leave both popovers open simultaneously if mutual exclusion isn't enforced in every module. | Independent booleans (`showFilterPopover` / `showColDropdown`) not always resetting the sibling boolean on toggle. | Audit all 15 table modules; enforce mutual exclusion on every Filter/Columns toggle. | In Progress |
| F-03 | **P2** | Unicode Emojis / Symbols | `bi-analytics-v2.component.html` (L10), `raw-materials.component.html` (L928,932,936), `resizable-table.directive.ts` (L336,411) | 6 remaining Unicode symbols (`✓`, `⚠`, `⚡`) mixed with Bootstrap Icons (`bi-*`). | Hardcoded characters in template/directive strings. | Replace all 6 with `<i class="bi ...">` Bootstrap Icons (or clean text in toast). | Planned |
| F-04 | **P1** | Dark Mode Component Overrides | `styles.scss`, `production.component.css`, `salaries.component.css` | `Production` `.table-unified-toolbar.no-print` and `Salaries` `Filters` button retained light-mode `#ffffff` background in Dark Mode (`task-1472`). | Scoped component CSS `!important` rules overriding global `body.dark-theme` selectors. | Add higher-specificity dark-mode rules in `styles.scss` (`html body.dark-theme .table-unified-toolbar`, `.btn-filter`, etc.) and verify `darkIssues=0`. | Planned |
| F-05 | **P1** | Table Header Clipping | `salaries.component.html/.css`, `transports.component.css`, `drivers.component.css` | `Paid Date` (`PAII`) and `Actions` row buttons slightly clipped in `Salaries` at 1440px; `Balance (₹)` tight on `Transport`. | `table-layout: fixed` with wide `DESIGNATION` / `STAFF MEMBER` columns or `min-width` on action cells. | Rebalance `Salaries` column % widths and `min-width: 0` on non-action cols. | Planned |
| F-06 | **P2** | Page 13 Modal Consistency | `styles.scss` (Shared Modal Shell) | Ensure all Add/Edit/View modals share Page 13 radius (`14px`), header spacing, section card surfaces, and sticky footer in both Light and Dark modes. | Module-specific CSS overrides on padding/border/footer. | Enforce unified Page 13 modal tokens in `styles.scss` for both Light and Dark modes. | Planned |

---

## 79-Item Mapping Checklist (Phase 6 Reference)

| Ref # | Popup / Modal | Module / File | Verified Status | Notes |
|---|---|---|---|---|
| 1 | Header Telemetry Popover | `layout/header/header.component.html` | PASS (Light & Dark) | Clean white/dark card, semantic green/amber dots (`ui_popups_audit.pdf` p. 1). |
| 2 | Notifications Dropdown | `layout/header/header.component.html` | PASS (Light & Dark) | Grouped alerts, readable timestamps (`ui_popups_audit.pdf` p. 2). |
| 3 | Report a Problem Modal | `layout/header/header.component.html` | PASS | Uses shared modal shell. |
| 4–7 | Production Filters, Columns, Add, Detail | `features/production/production.component.html` | PASS (pp. 3–5) | Fix `.table-unified-toolbar` dark bg (F-04). |
| 8–10 | Monthly Summary Filters, Columns, Form | `features/production/production.component.html` | NEEDS POLISH (F-01) | Form opens inline below chart (`ui_popups_audit.pdf` p. 8). |
| 11–14 | Inventory Filters, Columns, Form (Master Ref), Detail | `features/inventory/inventory.component.html` | PASS (Master Ref p. 11) | Page 13 Master reference implemented cleanly. |
| 15–16 | Machines Columns, Machine Form | `features/machines/machines.component.html` | VERIFIED IN CODE | Uses shared modal shell + Page 13 tokens. |
| 17–20 | Raw Materials Filters, Columns, Form, Detail | `features/raw-materials/raw-materials.component.html` | NEEDS POLISH (F-01, F-03) | Replace `✓` symbols (L928–936). |
| 21–24 | Vendor Filters, Columns, Form, Detail | `features/vendors/vendors.component.html` | VERIFIED IN CODE | Mutual exclusion & Page 13 modal shell verified. |
| 25–28 | Sales Filters, Columns, Form, Detail | `features/sales/sales.component.html` | PASS (pp. 15–17) | Clean Page 13 form modal with live order summary panel. |
| 29–31 | Dispatch Filters, Form, Detail | `features/dispatch/dispatch.component.html` | VERIFIED IN CODE | Uses shared modal/popover tokens. |
| 32–35 | Transport Filters, Columns, Form, Detail | `features/transports/transports.component.html` | PASS (Tightened) | Header shortened to `Balance (₹)`. |
| 36–37 | Drivers Columns, Form | `features/drivers/drivers.component.html` | PASS (Tightened) | UUID truncated; column widths rebalanced. |
| 38–41 | Parties Filters, Columns, Form, Detail | `features/party/party.component.html` | PASS (pp. 18–20) | Mutual exclusion fixed (`popup_12_parties_columns.png`); Page 13 form verified. |
| 42–45 | Payment Registry Filters, Columns, Form, Detail | `features/payments/payments.component.html` | VERIFIED IN CODE | Uses shared modal/popover tokens. |
| 46–49 | Invoices Filters, Columns, Form, Detail | `features/invoices/invoices.component.html` | VERIFIED IN CODE | Print/PDF layout preserved. |
| 50–53 | Bank Ledger Filters, Columns, Form, Detail | `features/bank/bank.component.html` | VERIFIED IN CODE | Uses shared modal/popover tokens. |
| 54–57 | Expenses Filters, Columns, Form, Detail | `features/expenses/expenses.component.html` | VERIFIED IN CODE | Uses shared modal/popover tokens. |
| 58–60 | Salaries Filters, Columns, Detail | `features/salaries/salaries.component.html` | NEEDS POLISH (F-04, F-05) | Fix `Filters` dark bg & `Paid Date` column width. |
| 61–64 | Employees Filters, Columns, Form, Detail | `features/employees/employees.component.html` | VERIFIED IN CODE | Subtab wrapping fixed. |
| 65 | Reports Filter | `features/reports/reports.component.html` | PASS | Header actions aligned on single row. |
| 66 | Audit Log Detail | `features/audit-logs/audit-logs.component.html` | PASS | Fixed `table-layout: fixed` for all 8 columns. |
| 67–68 | Problem Reports Filter, Detail | `features/feedback-reports/feedback-reports.component.html` | VERIFIED IN CODE | Uses shared modal/card tokens. |
| 69–79 | Settings Legal Entity, Bank, Dept, Dynamic Field, User, Permissions, Profile, Role, Feature, Developer API Key | `features/settings/settings.component.html` | PASS (Header & Dark Mode) | Unified white/dark header card, wrapped subtabs, dark tab strip fixed. |
