# Futane Agro ERP — Page 13 Popup Standardization Audit

> **Master Reference:** `Inventory → Log Finished Crate Entry` (`inventory.component.html` / `inventory.component.css`, corresponding to `ui_popups_audit.pdf` Page 13).  
> **Note:** `ui_popups_audit.pdf` is not present in the workspace; this audit compares all Angular popup/modal/drawer/popover templates and CSS in `frontend/src/` directly against the Page 13 `inventory.component` implementation.

---

## 1. Master Design Spec (Page 13 — `inventory.component.html` / `.css`)
- **Backdrop:** `rgba(15, 23, 42, 0.65)`, `backdrop-filter: blur(8px) saturate(140%)`.
- **Popup Container:** `#ffffff` (`#172823` in dark mode), `12px–14px` radius, `0 25px 50px -12px rgba(0,0,0,0.25)` shadow, `1px solid var(--border-color)`, centered, `max-height: 88vh`, flex column (`overflow: hidden`).
- **Header:** `padding: 16px 20px`, `1px solid var(--border-color)` bottom separator, `40×40` green icon badge (`#ecfdf5` / `var(--primary)`), `16px` bold title + `11.5px` muted subtitle, `34×34` rounded close button on the right.
- **Section Cards:** `.form-section-card` (`#f8fafc` light / `#1E342D` dark, `10px` radius, `14px 16px` padding, `1px solid var(--border-color)`), `13px` bold section title with icon.
- **Form Controls & Calculation Box:** `2-col` / `3-col` grid (`gap: 12px`), `11.5px` `600` labels above `38px` inputs, `.formula-preview-box` dashed preview with green `.calculated-stock-badge`.
- **Footer:** Sticky `padding: 14px 20px`, `border-top: 1px solid var(--border-color)`, `#f8fafc` (`#1E342D` dark) surface, Cancel + Primary right-aligned with `10px` gap.

---

## 2. Components Inspected & Inconsistencies Found

| Module / Component | Popup / Variant Types | Inconsistencies vs Page 13 |
|---|---|---|
| **Global Header** (`header.component`, `app.component`) | Telemetry popover, Notification dropdown, User menu, Report Problem modal | Telemetry title wraps to 2 lines; popovers lack unified `max-height`, border/shadow tokens, and dark-mode contrast. |
| **Production & Monthly Summary** (`production.component`) | Filter popover, Column manager, Add/Edit drawer, Dossier | Column labels touch `↑`/`↓` reorder buttons; dark-mode card/input surfaces differ from Page 13. |
| **Inventory** (`inventory.component`) | **Master Page 13** drawer, Stock Adjustment modal, Filter & Column popovers | Serves as the master reference. |
| **Machines** (`machines.component`) | Form modal/drawer, Column manager | Modal header/footer padding, close button, and dark-mode section cards differ from Page 13. |
| **Raw Materials** (`raw-materials.component`) | Filter, Column manager, Form drawer, Dossier | Checkboxes use default browser blue instead of Emerald (`#0B6B50`); dark-mode section surfaces inconsistent. |
| **Vendors** (`vendors.component`) | Filter, Column manager, Form drawer, Dossier | Modal/drawer header & footer padding and dark-mode surface variance. |
| **Sales** (`sales.component`) | Filter, Column manager, Form drawer, Sales Dossier | Large dossier and form footer spacing; dark-mode surface & border contrast. |
| **Dispatch** (`dispatch.component`) | Filter, Column manager, Form drawer, Waybill/Dossier | Dossier/waybill outer chrome differs from Page 13 shell. |
| **Transport & Drivers** (`transports.component`, `drivers.component`) | Filter, Column manager, Form drawer, Dossier | `transports`: `toggleColDropdown` does not close `showFilterPopover`; footer/section card padding differs. |
| **Parties** (`party.component`) | Filter, Column manager, Form drawer, Party Dossier | Dossier card borders and dark-mode input contrast. |
| **Payment Registry** (`payments.component`) | Filter, Column manager, Record Payment modal, Receipt Voucher | `toggleFilterPopover` does not close `showColDropdown`; voucher outer modal chrome differs. |
| **Invoices** (`invoices.component`) | Filter, Column manager, Invoice modal, Tax Invoice PDF Preview | Dark-mode backdrop/chrome around white A4 invoice preview needs clean separation. |
| **Bank Ledger** (`bank.component`) | Filter, Column manager, Transaction modal, Detail modal | `toggleColDropdown` does not close `showFilterPopover`; inconsistent modal header/footer padding. |
| **Expenses** (`expenses.component`) | Filter, Column manager, Expense modal, Voucher modal | `toggleColDropdown` does not close `showFilterPopover`; voucher modal footer spacing. |
| **Salaries & Employees** (`salaries.component`, `employees.component`) | Filter, Column manager, Salary Slip, Employee Dossier | `toggleColDropdown` does not close `showFilterPopover` in both; dark-mode modal/tab surfaces inconsistent. |
| **Reports, Audit Logs, Problem Reports** (`reports`, `audit-logs`, `feedback-reports`) | Filter popovers, Forensic Detail modal, Feedback modal | JSON/detail modal dark-mode contrast and header/footer padding differ. |
| **Settings & Developer Hub** (`settings.component`) | Entity, Bank, Dept, Custom Field, Users/RBAC, Feature Flags, API Key modal | Bottom checkboxes clip above sticky footer; checkboxes use default browser blue; dark-mode contrast gaps. |
