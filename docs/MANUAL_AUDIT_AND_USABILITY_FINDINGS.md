# Futane Agro ERP — Existing Manual Audit & Usability Findings

> **Note on "204-Page Manual":** No literal 204-page PDF/DOCX manual file exists in this repository workspace. The existing user-facing manuals in the repo are:
> 1. `docs/sop/project_sop_documentation.md` (SOP & Client Presentation Manual)
> 2. `docs/MASTER_PROJECT_SOP_AND_USER_GUIDE.md` (Master SOP & Complete User Guide)
>
> Below is the section-by-section comparison of both existing manuals against the **actual running application**, followed by **usability & RBAC problems** discovered while writing simple step-by-step training instructions.

---

## Part 1: Outdated / Mismatched Sections in Existing Manuals

### A. `docs/sop/project_sop_documentation.md`
| Manual Section | What the Manual Says | What the Real App Actually Has |
|---|---|---|
| **§1 Architecture & Ports** | Angular Port `4200`, Spring Boot Port `8080`, **MySQL** (`futane_agro`), **Java 8**, `localtunnel`, **Power BI Analytics Iframe** | Frontend runs on Port **`4300`**, Backend on **`8081`** (lite/UAT) or internal `8080` (prod), **PostgreSQL 16** (`futane_erp_uat` / `futane_erp_prod`), **Java 17**, Nginx/Docker Gateway, and native Angular **Analytics / BI** tab (no Power BI iframe). |
| **§2 Database Schema (`User`)** | Lists roles as `ADMIN, MANAGER, ACCOUNTANT, OPERATOR` | Real RBAC has **6 roles**: `SUPER_ADMIN`, `ADMIN`, `MANAGER`, `ACCOUNTANT`, `OPERATOR`, `VIEWER`. |
| **§3.1 Login & OTP** | Says OTP has a `120-second timer` and is printed in a green box on screen; default login `admin / admin123` | In `lite`/UAT, OTP/MFA is configurable (`auth.mfa.firebase.enabled=false`); `SUPER_ADMIN` / `superadmin123` only exists in `demo` profile, while `prod` generates a first-login password with forced change. |
| **§3.5 HR & Payroll** | Calls the sidebar tab **`HR & Payroll`** | Real sidebar has **`Employees`** (under *Management*) and **`Salaries`** (under *Finance*). |
| **§4 Excel Import** | Describes only 2 sheets (`Party`, `Inventory`) with 3–4 basic columns | Real `DataImportService` / `ExcelImporterService` supports multi-entity imports with GSTIN, State, Crate Material, etc. |

### B. `docs/MASTER_PROJECT_SOP_AND_USER_GUIDE.md`
| Manual Section | What the Manual Says | What the Real App Actually Has |
|---|---|---|
| **§4 Role Descriptions (`MANAGER`)** | Describes `MANAGER` as *"Factory Supervisor: Production batch entry (PPD/PPM), shift assignments, inventory reorders, machine maintenance"* | In `app.component.ts`, `MANAGER` sees **21 tabs** (Sales, Dispatch, Finance, HR, Reports, etc.), not just factory supervision. |
| **§4 Role Descriptions (`OPERATOR`)** | Describes `OPERATOR` as *"Machine Operator: Real-time production counts, crate quality rejection tracking"* | In `app.component.ts`, `OPERATOR` also sees `Inventory` and `Raw Materials`, but does **not** see `Dispatch`, `Transport`, or `Drivers`. |
| **§6 Navigation Grid** | Lists tabs as `Billing Hub`, `Logistics`, `CRM Parties`, `HR & Staff`, `Finance/Tax`, `Settings` | Real sidebar groups are: **Dashboard**, **Operations** (`Production`, `Monthly Summary`, `Inventory`, `Machines`), **Supply Chain** (`Raw Materials`, `Vendors`, `Sales`, `Dispatch`, `Transport`, `Drivers`, `Parties`), **Finance** (`Payment Registry`, `Invoices`, `Billing Hub`, `Bank Ledger`, `Expenses`, `Salaries`), **Management** (`Employees`, `Reports`, `Analytics / BI`), **Administration** (`Audit Logs`, `System Settings`). |
| **§6.2 Billing & GST Invoices** | Mentions `PENDING → GENERATED → DISPATCHED → PAID` status on Invoices | Real **Sales** rows have separate **Outward** (`Ready for Outward` / `Dispatched`) and **Payment** (`Unpaid` / `Partial` / `Paid`) pills; Invoices show payment status (`PAID` / `PENDING` / `PARTIAL`). |

---

## Part 2: Usability & RBAC Problems Discovered While Writing Simple Training Steps

> Remember: **No application code was changed** for this training pass. These items are flagged for future fixes because they are hard to explain to floor staff in simple steps:

1. **Critical — `MANAGER` Role Blocked on Backend Write Endpoints (`SecurityConfig.java`):**
   - *Symptom:* In `app.component.ts`, `MANAGER` sees 21 operational tabs (Sales, Dispatch, Production, Payments, etc.), **but** `SecurityConfig.java` lines `113–120` only list `SUPER_ADMIN`, `ADMIN`, `ACCOUNTANT`, `OPERATOR`, `VIEWER` — omitting `MANAGER`! A `MANAGER` user gets `403 Forbidden` when trying to save records.
   - *Fix recommendation:* Add `"MANAGER"` to the operational `hasAnyRole(...)` matchers in `SecurityConfig.java` (excluding `/api/admin/**`, `/api/users/**`, `/api/audit-logs/**`).

2. **Confusing — `ACCOUNTANT` Frontend Menu vs Backend Permissions (`app.component.ts` vs `SecurityConfig.java`):**
   - *Symptom:* `SecurityConfig.java` allows `ACCOUNTANT` on `/api/sales/**`, `/api/parties/**`, `/api/vendors/**`, `/api/bank/**`, **but** `app.component.ts:881` hides `Sales`, `Parties`, `Vendors`, and `Bank Ledger` from `ACCOUNTANT` by default! An Accountant cannot even open **Bank Ledger** to reconcile bank statements without `SUPER_ADMIN` editing Role Permissions.
   - *Fix recommendation:* Add `'bank'`, `'parties'`, `'sales'`, `'vendors'` (at least view/read) to `accountantTabs` in `app.component.ts`.

3. **Confusing — No Dedicated `DISPATCH` / `STORE` Role (`OPERATOR` Hides Dispatch):**
   - *Symptom:* Dispatch/Store staff logged in as `OPERATOR` cannot see `Dispatch`, `Transport`, or `Drivers` in the sidebar (`app.component.ts:886`), even though `SecurityConfig.java:120` explicitly allows `OPERATOR` on `/api/dispatch/**`, `/api/transports/**`, `/api/drivers/**`!
   - *Fix recommendation:* Either include `dispatch`, `transports`, `drivers` in `operatorTabs` or add a dedicated `DISPATCH` / `STORE` role.

4. **Hard to Explain — Raw 36-Character UUIDs in Sales `ORDER REF` Column:**
   - *Symptom:* In `Supply Chain → Sales` (`04_sales.png`), the `ORDER REF` column displays full 36-char UUIDs like `#dbf40b08-1252-4808-8c4c-ff53ce5ead6f`, making it very hard for staff to read aloud over the phone or match against a printed challan.
   - *Fix recommendation:* Display a short human-readable order number (`#ORD-DBF40B08`) in the table cell (matching what we already did inside the Sales Order Dossier pop-card).

5. **Hard to Explain — Sales vs Invoices Two-Step Confusion:**
   - *Symptom:* Staff often ask whether to create a bill in **Sales** or **Invoices** or **Billing Hub**, because all three appear separately in the sidebar.
   - *Fix recommendation:* Add a brief helper banner in **Invoices** ("Invoices are auto-generated from Sales Orders — use Sales to create new orders") and a direct **View Invoice PDF** action button on each Sales row.
