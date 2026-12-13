# Futane Agro ERP — Product Roadmap & Backlog

> **Goal:** Turn pilot feedback, statutory compliance needs, and operational friction into a prioritized, predictable release plan.

---

## 1. Release Rhythm
- **Bi-Weekly Feature + Fix Release (Every 2 Weeks):** Bug fixes from triage + **1 prioritized improvement** from the Top 10 backlog.
- **Hotfix Path (`hotfix/*`):** Reserved strictly for **S1** incidents (money/GST/legal impact or system down).
- **Quarterly Hardening Release (No New Features):** Dependency & security updates (`npm audit`, OWASP CVSS fixes), query/index tuning, dead-code cleanup, and restore drills.

---

## 2. Prioritization Formula
$$\text{Priority Score} = \frac{\text{Impact (1–5)} \times \text{Frequency (1–5)}}{\text{Effort Weight (S=1, M=2, L=3)}}$$

- **Override Rule:** Statutory compliance items (e.g., GST e-invoicing, credit/debit notes once confirmed by CA) and **S1** bugs always rank **first** regardless of formula score.
- **Frequency Scale (1–5):** `1` = Quarterly/rare, `2` = Monthly, `3` = Weekly, `4` = Daily (some users), `5` = Daily (all/most transactions).

---

## 3. Scored Top 10 Backlog

| Rank | Item | Source | User Group | Problem | Freq (1–5) | Impact (1–5) | Effort (S=1,M=2,L=3) | Score | Risk | Depends On | Target Release |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- | :--- |
| **1** | **E-Invoicing (IRN/QR) & E-Way Bill** *(behind `gst.einvoice.enabled`)* | Compliance | Accountant, Dispatch, Owner | Manual portal entry if turnover crosses threshold; risk of dispatch without EWB | 5 | 5 | L (3) | **Compliance First** (8.33) | IRP downtime; immutable invoice rules | CA confirmation + GST GSP credentials | `v6.3.0` |
| **2** | **Credit & Debit Notes (GST Returns)** | Compliance | Accountant, Owner | No formal GST credit/debit note flow for post-IRN edits or sales returns | 3 | 5 | M (2) | **Compliance First** (7.50) | Wrong GST reversal or stock mismatch | CA tax/numbering confirmation | `v6.3.0` |
| **3** | **Period Locking GA Rollout** *(enable `feature.locked_periods.enabled`)* | Compliance / Owner | Accountant, Super Admin | Dated entries in closed months can still be edited until flag is enabled | 2 | 5 | S (1) | **10.00** | Support requests if closed too aggressively | Owner/CA cutoff dates (Part 3) | `v6.2.0` |
| **4** | **Bulk-Import Error Reports (Row-Level CSV)** | Pilot Report | Admin, Accountant | Bulk Excel/CSV imports fail without downloadable per-row error reasons | 3 | 4 | S (1) | **12.00** | Partial imports if transaction boundary isn't atomic | `ExcelImporterService` | `v6.2.0` |
| **5** | **Saved Filters & Saved Report Views** | Pilot Report | Manager, Accountant | Users re-apply the same date/party/status filters daily | 5 | 3 | S (1) | **15.00** | Stale saved schema after filter changes | Local/user-pref storage | `v6.2.1` |
| **6** | **Mobile-Friendly Production Entry** | Pilot Report | Plant Operator | Shift supervisors enter `ppd` logs on phones/tablets on the factory floor | 5 | 4 | M (2) | **10.00** | Accidental double-taps on slow shop-floor Wi-Fi | Idempotency keys (already active) | `v6.4.0` |
| **7** | **Party Ledger Statements & Aging Reports** | Owner Request | Accountant, Owner | Hard to share 30/60/90-day overdue summaries with buyers | 4 | 4 | M (2) | **8.00** | Statement mismatch if unallocated payments exist | Nightly reconciliation (Part 4) | `v6.4.0` |
| **8** | **Attendance Linked to Salary** | Owner Request | HR / Admin, Accountant | Attendance is tracked separately from monthly payroll calculation | 4 | 4 | M (2) | **8.00** | Overtime/leave edge cases causing salary disputes | Owner payroll rules | `v6.5.0` |
| **9** | **Approval Workflows (Payments > Threshold)** | Owner Request | Owner, Accountant | High-value payouts/expenses lack a 2-step Owner sign-off | 3 | 4 | M (2) | **6.00** | Bottleneck if Owner is unreachable | Threshold rule from Owner | `v6.5.0` |
| **10** | **Purchase Orders & GRN for Raw Materials** | Owner Request | Store Manager, Accountant | Raw material intake isn't formally matched against a PO before vendor payment | 4 | 4 | L (3) | **5.33** | Added data-entry steps for small cash purchases | Vendor & Raw Material modules | `v6.6.0` |

### Top 10 Reasoning
- **Items 1–2** lead on **statutory compliance** (cannot be delayed once turnover/CA rules apply).
- **Items 3–5** are **high-leverage small efforts (`S`)** that eliminate daily friction (`Saved Filters`, `Bulk-Import Error Reports`) and lock historical books (`Period Locking GA`).
- **Items 6–10** tackle the highest-frequency operational workflows (`Mobile Production`, `Party Aging`, `Attendance -> Salary`, `Payment Approvals`, `PO/GRN`) in staged `M`/`L` releases.

---

## 4. Detailed Evaluation of All 14 Candidates (Estimate & Recommend Only)

| # | Candidate | What User Does Today | What It Saves (Time / Errors) | Rough Effort | What Could Go Wrong | Recommendation |
| :-: | :--- | :--- | :--- | :---: | :--- | :--- |
| 1 | **E-Invoicing & E-Way Bill** | Enters invoice/transport details manually on NIC/IRP portal if applicable | Eliminates double entry and wrong HSN/GSTIN/distance penalties | **L** (2–3 wks) | IRP outage, duplicate IRN, editing post-IRN invoice | **Build behind `gst.einvoice.enabled`** after CA confirms applicability |
| 2 | **Credit & Debit Notes** | Adjusts balances informally or edits/cancels sales | Legal GST-compliant return & rate-difference adjustments | **M** (1–2 wks) | Double stock restock or GSTR-1 mismatch | **Build with #1** after CA confirms numbering series |
| 3 | **Period Locking** | Relies on staff discipline not to edit closed months | Prevents accidental backdated changes to filed GST/books | **S** (built; config only) | Staff blocked from genuine late corrections without Super Admin reopen | **Enable in `v6.2.0`** once Owner sets cutoff dates |
| 4 | **Approval Workflows** | Verbal/WhatsApp approval before accountant records high-value payment | Enforces maker-checker control over large cash/bank outflows | **M** (1–2 wks) | Operational delay if approver is offline; needs delegation | **Build in `v6.5.0`** for payments/expenses above owner threshold |
| 5 | **Recurring Invoices** | Clones or manually re-creates monthly retainer/rental invoices | Saves repetitive monthly billing & prevents missed bills | **M** (1 wk) | Generating invoices for paused/closed contracts | **Defer to `v6.7+`** unless monthly recurring billing is high volume |
| 6 | **Party Ledger & Aging** | Exports sales/payments to Excel to compute 30/60/90-day dues | Instant collection follow-ups and fewer balance disputes | **M** (1–2 wks) | Confusion over unallocated on-account payments | **Build in `v6.4.0`** (high ROI for cashflow) |
| 7 | **PO & GRN for Raw Materials** | Records raw material inward directly without formal PO matching | Prevents over-billing by vendors and tracks partial deliveries | **L** (2–3 wks) | Extra steps slow down urgent spot purchases | **Build in `v6.6.0`** with optional fast-track GRN |
| 8 | **Batch/Lot Traceability (QR)** | QR exists on crates/inventory, but defects aren't traced back to raw-material batch | Isolates defective crate batches to specific resin lot/shift/machine | **L** (2–3 wks) | Operators skipping QR scans during busy shifts | **Defer to `v6.7+`** unless buyer audits require lot recall |
| 9 | **Preventive Maintenance** | Tracks machine breakdowns reactively | Reduces unplanned downtime via hour/date service reminders | **M** (1–2 wks) | Alert fatigue if schedules aren't kept up to date | **Defer to `v6.7+`** |
| 10 | **Attendance Linked to Salary** | Enters attendance/days worked manually when generating salaries | Eliminates payroll calculation errors and saves HR time | **M** (1–2 wks) | Disputes over half-days, holidays, and advance deductions | **Build in `v6.5.0`** after confirming wage rules |
| 11 | **Customer Portal** | Calls/WhatsApps accountant for invoice copies and payment links | Self-service invoice PDFs + instant Razorpay payment | **L** (3 wks) | Account-takeover / OTP SMS cost / exposing another party's ledger | **Defer to `v6.8+`**; WhatsApp PDF + Razorpay links already cover 80% |
| 12 | **Mobile-Friendly Production Entry** | Uses desktop browser or paper register, then types into ERP later | Real-time shift counts with fewer transcription errors | **M** (1–2 wks) | Small-screen fat-finger entries; offline Wi-Fi drops | **Build in `v6.4.0`** |
| 13 | **Bulk-Import Error Reports** | Re-checks entire Excel sheet manually when an import fails | Pinpoints exact failing row & column in a downloadable CSV | **S** (3–4 days) | Misleading row numbers if blank rows are skipped | **Build in `v6.2.0`** |
| 14 | **Saved Filters & Report Views** | Re-selects filters on every visit to Sales/Invoices/Reports | Saves 5–10 clicks per task for daily operators | **S** (2–3 days) | Saved filter hides newly added records unexpectedly (needs clear "Filter Active" badge) | **Build in `v6.2.1`** |
