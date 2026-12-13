# Futane Agro ERP — Complete UI/UX Popup, Modal & Popover Issue Register

**Reference:** `ui_popups_audit.pdf` (79 pages, 23 module areas)  
**Target Design System:** Forest Green (`#052E2B` / `#064E3B`) + Interactive Emerald (`#0B6B50`) + Champagne Amber (`#D6A756`), Light (`#F4F7F5` / `#FFFFFF`) & Charcoal-Green Dark (`#101B18` / `#172823` / `#1E342D`).

---

## 1. Page-by-Page Mapping (Pages 1–79)

| PDF Pages | Module Area | Components / Files | Key Findings | Severity |
|---|---|---|---|---|
| 1–3 | Global Header (Telemetry, Notifications, Report Problem) | `header.component.html`, `header.component.css`, `app.component.html` | Telemetry title wraps onto 2 lines; popovers need unified shadow/radius/dark-mode tokens; Report modal needs consistent footer & dark-mode surface. | **P1 / P2** |
| 4–7 | Production (Filter, Columns, Form Drawer, Dossier) | `production.component.html`, `production.component.css`, `production.component.ts` | **Filter & Columns popovers stay open simultaneously**; `"Total Production"` label touches `↑` reorder button; Dossier & Drawer need dark-mode surface parity. | **P1** |
| 8–10 | Monthly Summary (Filter, Columns, Form Drawer) | `production.component.html`, `production.component.css` | Same simultaneous Filter + Columns popover overlap; shared `.col-manager-popover` spacing. | **P1** |
| 11–14 | Inventory (Filter, Columns, Form Drawer, Dossier) | `inventory.component.html`, `inventory.component.css` | Popover mutual exclusion; consistent `filter-popover` / `col-manager-popover` padding & dark-mode contrast. | **P1 / P2** |
| 15–16 | Machines (Columns, Form Drawer) | `machines.component.html`, `machines.component.css` | Drawer header/footer spacing and dark-mode input/surface parity. | **P2** |
| 17–20 | Raw Materials (Filter, Columns, Form Drawer, Dossier) | `raw-materials.component.html`, `raw-materials.component.css` | Popover mutual exclusion; consistent checkbox `accent-color` (`#0B6B50`) and modal footer alignment. | **P2** |
| 21–24 | Vendors (Filter, Columns, Form Drawer, Dossier) | `vendors.component.html`, `vendors.component.css` | Consistent popover header/footer and dossier modal dark-mode contrast. | **P2** |
| 25–28 | Sales (Filter, Columns, Form Drawer, Dossier) | `sales.component.html`, `sales.component.css`, `sales.component.ts` | **Filter & Columns popovers open simultaneously**; standardizing popover max-height & dark-mode surfaces. | **P1** |
| 29–31 | Dispatch (Filter, Form Drawer, Dossier) | `dispatch.component.html`, `dispatch.component.css` | Drawer & dossier modal surface/border consistency in both themes. | **P2** |
| 32–35 | Transport (Filter, Columns, Form Drawer, Dossier) | `transports.component.html`, `transports.component.css` | Popover spacing & mutual exclusion; modal footer button alignment. | **P2** |
| 36–37 | Drivers (Columns, Form Drawer) | `drivers.component.html`, `drivers.component.css` | Column popover & enrollment drawer padding and dark-mode parity. | **P2** |
| 38–41 | Parties (Filter, Columns, Form Drawer, Dossier) | `party.component.html`, `party.component.css` | Popover mutual exclusion; consistent dossier card borders. | **P2** |
| 42–45 | Payment Registry (Filter, Columns, Form Drawer, Voucher) | `payments.component.html`, `payments.component.css` | Popover mutual exclusion; voucher modal print/close button alignment. | **P2** |
| 46–49 | Invoices (Filter, Columns, Form Drawer, Tax Invoice Modal) | `invoices.component.html`, `invoices.component.css` | Invoice preview modal dark-mode backdrop/chrome vs clean white A4 print sheet preservation. | **P2** |
| 50–53 | Bank Ledger (Filter, Columns, Form Drawer, Detail Modal) | `bank.component.html`, `bank.component.css` | Popover mutual exclusion; consistent modal & drawer padding. | **P2** |
| 54–57 | Expenses (Filter, Columns, Form Drawer, Voucher Modal) | `expenses.component.html`, `expenses.component.css` | Popover mutual exclusion; consistent voucher modal footer. | **P2** |
| 58–60 | Salaries (Filter, Columns, Voucher Modal) | `salaries.component.html`, `salaries.component.css` | Popover mutual exclusion; salary slip modal dark-mode chrome. | **P2** |
| 61–64 | Employees (Filter, Columns, Form Drawer, Dossier) | `employees.component.html`, `employees.component.css` | Popover mutual exclusion; multi-tab employee dossier dark-mode contrast. | **P2** |
| 65 | Reports & Export (Filter Popover) | `reports.component.html`, `reports.component.css` | Filter popover alignment and dark-mode surface. | **P3** |
| 66 | Audit Logs (Forensic Detail Modal) | `audit-logs.component.html`, `audit-logs.component.css` | JSON payload modal dark-mode surface/code block contrast. | **P2** |
| 67–68 | Problem Reports (Filter, Detail Modal) | `feedback-reports.component.html`, `feedback-reports.component.css` | Filter & detail modal consistent padding and button variants. | **P3** |
| 69–78 | Settings Forms & Administration (Entity, Bank, Dept, Custom Field, Users/RBAC, Feature Flags) | `settings.component.html`, `settings.component.css` | Add Legal Entity modal bottom checkbox slightly clipped above footer; Custom Module Access checkboxes use default browser blue instead of Emerald (`#0B6B50`); dark-mode modal/input parity. | **P1 / P2** |
| 79 | Developer Hub / API Keys (Generate API Key Modal) | `settings.component.html`, `settings.component.css` | Modal padding, monospace key preview, and dark-mode contrast. | **P2** |

---

## 2. Prioritized Global Root Causes & Fixes
1. **P1 — Mutual Exclusion of Filter & Column Popovers**: Ensure opening a Columns popover closes any open Filter popover (and vice-versa) in `production`, `sales`, `inventory`, `raw-materials`, `vendors`, `transports`, `party`, `payments`, `invoices`, `bank`, `expenses`, `salaries`, `employees`.
2. **P1 — Global Popover, Modal & Drawer Standard (`styles.scss`)**:
   - Unify `.filter-popover`, `.col-manager-popover`, `.telemetry-popover-menu`, `.notif-dropdown`, and `.user-dropdown` with `border-radius: 12px`, `border: 1px solid var(--border-color)`, `box-shadow: var(--shadow-dropdown)`, `max-height: 70vh; overflow-y: auto;`, and proper `z-index`.
   - Fix `.col-manager-popover` item row gap/truncation so column labels never touch `↑` / `↓` reorder buttons.
   - Fix `.modal-body` / `.erp-drawer-body` bottom padding (`padding-bottom: 20px`) so last form fields/checkboxes never clip above sticky footers.
   - Unify `input[type="checkbox"]` `accent-color: var(--brand-primary, #0B6B50)` across all forms/modals (removing default browser blue).
3. **P1 — Complete Dark-Mode Parity for All Popups, Modals, Drawers & Checkboxes (`styles.scss`)**:
   - Ensure every `.filter-popover`, `.col-manager-popover`, `.erp-modal`, `.modal-dialog-custom`, `.erp-drawer`, `.telemetry-popover-menu`, and `.notif-dropdown` uses `#172823` card surface, `#1E342D` secondary surface, `#F0F6F2` primary text, and `#2C4439` borders in `body.dark-theme` / `[data-theme="dark"]`.
4. **P2 — Header Telemetry Popover Title Wrapping**: Prevent `Infrastructure Telemetry` from wrapping to 2 lines by giving `.telemetry-popover-menu` `min-width: 290px` and `white-space: nowrap` on the title.
