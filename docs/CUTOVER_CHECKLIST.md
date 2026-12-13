# Futane Agro ERP — Production Cutover Checklist & Opening Balance SOP

Use this checklist when transitioning from legacy registers/Excel/Tally to **Futane Agro ERP** in clean-install production mode (`SPRING_PROFILES_ACTIVE=prod,lite` or `prod,scale`).

---

## 1. Opening Balance Entry Order (Strict Sequence)

Enter opening data in this exact order so foreign keys, GST states, and stock formulas never break:

| Step | Module & Menu Path | What to Enter | Source Document | Sign-Off Role |
|---|---|---|---|---|
| **1** | **Company & Bank Setup**<br>`System Settings → Billing Companies & Bank Accounts` | Legal Name, GSTIN (`27AAACF2920A1ZX`), State (`27`), Invoice Prefix, Primary Bank Account & IFSC | GST Certificate & Bank Mandate | `SUPER_ADMIN` + `ACCOUNTANT` |
| **2** | **Parties (Customers)**<br>`Supply Chain → Parties` (or Excel Import) | All active buyers with exact 15-char **GSTIN**, State, City, Mobile, Address | Legacy Party Master / Tally Sundry Debtors | `MANAGER` + `ACCOUNTANT` |
| **3** | **Vendors (Suppliers)**<br>`Supply Chain → Vendors` | All active raw-material/packaging suppliers with GSTIN, Mobile, Contact | Legacy Vendor Master / Tally Sundry Creditors | `MANAGER` |
| **4** | **Employees & Drivers**<br>`Management → Employees` & `Supply Chain → Drivers` | Active staff (Base Salary, Bank/IFSC, Aadhaar) & Drivers (Mobile, DL No.) | HR Register | `ACCOUNTANT` + `MANAGER` |
| **5** | **Inventory Opening Stock**<br>`Operations → Inventory` | Physical crate count per **Crate Type** & **Material** as **Opening Stock** (cutoff date) | Physical Warehouse Stock Count Sheet | `OPERATOR` (Store) + `MANAGER` |
| **6** | **Raw Material Opening Stock**<br>`Supply Chain → Raw Materials` | Closing kg of HDPE / PP / Masterbatch as opening batch | Store Weighbridge Sheet | `OPERATOR` + `MANAGER` |
| **7** | **Bank Ledger Opening Balance**<br>`Finance → Bank` | Opening bank balance as a `CREDIT` entry dated `Cutover Date - 1` | Bank Statement Closing Balance | `ACCOUNTANT` |
| **8** | **Open Unpaid Sales / Advances**<br>`Supply Chain → Sales` & `Finance → Payment Registry` | Only **unpaid / partially paid** open orders as of cutover date, plus any unadjusted customer advances as *General Payment (No Invoice)* | Aged Receivables List | `ACCOUNTANT` + `SUPER_ADMIN` |

> **Important:** After entering Step 8 (open unpaid sales), verify **Inventory Available Stock** (`Opening + Produced - Sold`) so cutover sales orders do not double-deduct stock already excluded from physical opening count.

---

## 2. Sign-Off Table (Before Opening Live Billing)

| Control Total | Legacy / Physical Figure (₹ / Qty) | ERP Figure (`Reports` / `Inventory`) | Variance | Signed By | Date & Time |
|---|---|---|---|---|---|
| **Total Crate Stock (Qty)** | | | `0` | Store / Manager | |
| **Raw Material Stock (kg)** | | | `0` | Production / Manager | |
| **Bank Closing Balance (₹)** | | | `₹0.00` | Accountant | |
| **Total Open Receivables (₹)** | | | `₹0.00` | Accountant | |
| **Total Open Payables / Vendors (₹)** | | | `₹0.00` | Accountant | |
| **Final Cutover Approval** | — | — | — | `SUPER_ADMIN` | |

---

## 3. Parallel-Run Daily Reconciliation Template (CSV / Excel)

During the 7-day parallel run (running old Excel/Tally alongside Futane Agro ERP at end-of-day `18:30`), fill one row per day in `cutover_parallel_reconciliation.csv`:

```csv
Date,Production_Crates_Legacy,Production_Crates_ERP,Sales_Total_Legacy_INR,Sales_Total_ERP_INR,Receipts_Legacy_INR,Receipts_ERP_INR,Expenses_Legacy_INR,Expenses_ERP_INR,Bank_Closing_Legacy_INR,Bank_Closing_ERP_INR,Variance_Notes,Accountant_Sign,Manager_Sign
2026-12-01,0,0,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,"Opening balance check","",""
2026-12-02,0,0,0.00,0.00,0.00,0.00,0.00,0.00,0.00,0.00,"","",""
```

---

## 4. Go / No-Go Criteria

**GO (Switch off legacy Excel/register)** only when ALL are true for 3 consecutive business days:
1. **Zero financial variance** (`₹0.00` difference) between legacy daily totals and ERP (`Sales`, `Payments`, `Bank`, `Expenses`).
2. **Zero stock variance** (`0` crate difference) between physical closing count and ERP `Inventory`.
3. **Invoice PDF & Tally XML verified**: At least 5 live GST invoices exported as PDF and imported cleanly into Tally.
4. **Nightly Backup & Restore tested**: Latest `pg_dump` `.sql` verified on a clean test database.
5. **All staff accounts active**: Every operator, accountant, and manager has logged in and changed their initial temporary password.

**NO-GO (Hold cutover)** if any of the following occur:
- Unexplained receivables or stock mismatch (`> ₹1` rounding or `> 0` crates).
- `403 Forbidden` or missing tabs blocking daily staff workflows.
- Backup/restore check fails or server RAM/health shows errors.

---

## 5. Rollback Steps (If Critical Issue Found After Go-Live)

1. **Freeze ERP Writes**: Inform staff to pause ERP entries and resume logging on the backup Excel/register.
2. **Take Immediate Snapshot**: Run `backup-database-now.bat` (or `System Settings → Backup & Restore → Create Backup`) so no post-cutover data is lost.
3. **Stop Application Containers** (keep `postgres_prod_data` intact):
   ```bash
   docker compose -f docker-compose.prod.yml stop backend-prod frontend-prod gateway
   ```
4. **Restore Pre-Cutover DB** (only if reverting to pre-cutover state):
   ```bash
   ./scripts/restore-postgres.sh ./backups/<pre_cutover_backup>.sql futane_erp_prod
   ```
5. **Re-deploy Previous Tag** if a code rollback is required:
   ```bash
   git checkout <previous-release-tag>
   docker compose -f docker-compose.prod.yml up -d --build
   ```
