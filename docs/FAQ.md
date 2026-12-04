# Futane Agro ERP — Frequently Asked Questions (FAQ)

All answers below are based on the real validation rules, RBAC permissions, and workflows in Futane Agro ERP.

---

## A. Customers (Parties), Vendors & Master Data

### 1. Why can't I delete this party or vendor?
Parties, vendors, drivers, or employees that already have linked transactions (sales orders, invoices, payments, raw material purchases, trips, or salaries) cannot be deleted to prevent orphaned financial ledgers. Also, only `ADMIN` and `SUPER_ADMIN` have delete permission (`canDelete()`). Edit/update the record instead, or contact `ADMIN` / `SUPER_ADMIN`.

### 2. Why do I get "Duplicate Party" or "A party with this GST or name already exists"?
The system checks for duplicate party names, contact numbers, and GSTINs (`isDuplicateParty()`). Search the **Parties** table first; if the customer already exists, edit that record instead of creating a new one.

### 3. Why do I get "Duplicate Staff Record" when adding an employee?
An employee with the same name or matching Aadhaar number already exists (`isDuplicateEmployee()`). Search **Management → Employees** first.

### 4. What happens if I enter a wrong GSTIN or leave it blank?
If GSTIN is blank, the buyer is treated as **UNREGISTERED**. If a 15-character GSTIN is entered, its first 2 digits determine the buyer's state code vs company state `27` (Maharashtra) for CGST+SGST vs IGST.

### 5. Why does Employees say "Bank account details must be at least 9 characters"?
The employee payroll form validates that bank account / IFSC details are at least 9 characters so NEFT/RTGS salary transfers have valid routing details.

### 6. Can I upload a PNG or JPG logo larger than 5 MB in System Settings?
No. `AdminControlCenterController` restricts company logos to **PNG or JPG** files with a maximum size of **5 MB**.

---

## B. Sales, Invoices, Payments & Tax (GST)

### 7. Why can't I enter a payment larger than the invoice/order balance?
Payment allocation validates that the entered amount does not exceed the remaining balance (`Amount cannot exceed remaining balance of ₹...`). For extra advance money, record it as **General payment (No Invoice)** in **Finance → Payment Registry**.

### 8. How do I record an advance payment when there is no invoice yet?
Go to **Finance → Payment Registry → + Record Payment**, select the **Party**, choose **General payment (No Invoice)**, enter the amount, date, and mode (Cash/UPI/Bank), and save. It appears in the party's ledger.

### 9. How do I correct a payment entered with the wrong amount or mode?
Go to **Finance → Payment Registry**, find the receipt row, and click the yellow **Edit** button. Updating the payment recalculates the linked Sales Order's paid and remaining balance automatically. (To delete a duplicate payment, ask `ADMIN` or `SUPER_ADMIN`.)

### 10. Why does my Invoice show CGST + SGST instead of IGST (or vice versa)?
Company state is **27 (Maharashtra)**. Parties in state `27` (or GSTIN starting with `27`) receive **9% CGST + 9% SGST** (18% total under HSN `3923`). Parties in any other state receive **18% IGST**.

### 11. Why does the invoice total differ by ₹0.40 from quantity × rate × 1.18?
Futane Agro ERP uses **"Round to Nearest 1"** on invoice totals (`Math.round`), matching standard Indian GST billing practice.

### 12. Why can't I manually type my own Invoice Number?
Invoice numbers are generated sequentially per financial year (April–March) by the backend to prevent gaps or duplicate statutory numbers.

### 13. Why does "Outstanding Receivables" look different on Dashboard vs Reports?
Refer to `docs/METRIC_DEFINITIONS.md` and the business-correctness audit: Reports filters by date range / invoice status differently than the Dashboard KPI. Always use the **Reports / Outstanding Ledger** date-filtered view when reconciling a specific period, and confirm with `SUPER_ADMIN` if a metric alignment update is pending.

### 14. Why did Razorpay payment verification fail with "Invalid payment signature"?
Either the payment callback is missing `razorpay_order_id` / `razorpay_payment_id`, the `RAZORPAY_WEBHOOK_SECRET` in `.env` doesn't match the Razorpay dashboard, or a duplicate webhook replay was rejected (`409 Conflict: Duplicate event replay rejected`).

---

## C. Production, Inventory, Raw Materials & Dispatch

### 15. Why does Inventory stock show negative (or lower than expected)?
Check three things: (1) Opening stock was not entered before sales were recorded, (2) A Sales Order was created before the Production shift batch was logged, or (3) Wrong **Crate Type** was selected on Production vs Sales. Edit the Production or Inventory opening stock to match physical count.

### 16. Does creating BOTH a Sales Order and a Dispatch deduct stock twice?
No. Stock (`soldStock`) is deducted when the **Sales Order** is saved. Creating a **Dispatch / Material Outward** links to the Sales Order for gate-pass tracking and does **not** deduct inventory a second time.

### 17. Why does Production block saving my shift batch?
If **Rejected Crates** is greater than **Total Production**, or negative numbers are entered (`Opening/Produced/Sold stock cannot be negative`), the form blocks saving. Enter valid non-negative **Successful** and **Rejected** counts.

### 18. Why does Monthly Summary say "A monthly summary for [Month] [Year] already exists"?
Only **one** Monthly Summary (`PPM`) record is allowed per Month + Year (`ProductionController:231`). Edit the existing row for that month instead of adding a new one.

### 19. How do I fix a wrong Crate Type on a saved Production batch?
Open **Operations → Production**, click the yellow **Edit** button on that batch row, change **Crate Type**, and click **Save**. Inventory recalculates automatically.

### 20. Why can't I approve an Online Storefront Order?
Check **Operations → Inventory** to ensure enough **Available Stock** exists for the requested crate type, and ensure you are logged in as `ADMIN`, `MANAGER`, or `SUPER_ADMIN` (or `OPERATOR` / `ACCOUNTANT` with storefront access).

---

## D. HR, Salaries & Expenses

### 21. Why does Salaries say "Cannot register payroll records for future months"?
`salaries.component.ts` blocks releasing payroll for any month/year in the future. Select the current month or a past month.

### 22. Can I release salary twice for the same employee in the same month?
No, duplicate monthly salary release for the same employee and month/year should be avoided (and blocked by payroll rules). Check the **Salaries** table for an existing `Paid` or `Pending` entry and edit it if needed.

### 23. Do "Pending" salaries count in Dashboard Total Expenses?
Only **Paid / Released** salaries count toward realized factory expenses alongside Raw Materials, Transport Rent, and logged Expenses.

---

## E. Login, Security, Roles & Permissions (RBAC)

### 24. Why did my account lock when logging in?
Entering an incorrect password **5 times** automatically locks the account for **30 minutes** (`AuthController` brute-force protection). Wait 30 minutes or ask `SUPER_ADMIN` to click **Reset Password** in **System Settings → Teams & Users**, which unlocks it immediately.

### 25. Why does the login screen say "Session expired"?
Your JWT access token expired or you were idle past the inactivity timeout. Click **Login again** and sign back in.

### 26. Why is the Delete (trash) button missing for Manager / Accountant / Operator?
By design (`app.component.ts:1319`), **only `SUPER_ADMIN` and `ADMIN`** can delete records. All other roles must ask an Admin to delete duplicates.

### 27. Why can't Accountant see Sales, Parties, or Bank in the sidebar?
In the default frontend RBAC matrix (`app.component.ts`), `ACCOUNTANT` sees 8 tabs (`Dashboard`, `Payment Registry`, `Invoices`, `Billing Hub`, `Expenses`, `Salaries`, `Reports`, `Analytics / BI`). Ask `SUPER_ADMIN` to enable additional tabs in **System Settings → Role Permissions** if needed.

### 28. Why can't Operator see Dispatch, Transport, or Drivers in the sidebar?
In the default frontend RBAC matrix, `OPERATOR` sees 6 tabs (`Dashboard`, `Production`, `Monthly Summary`, `Inventory`, `Raw Materials`, `Machines`). Dispatch/Transport/Drivers are enabled by default for `MANAGER` / `ADMIN` / `SUPER_ADMIN`, or can be granted to `OPERATOR` in **System Settings → Role Permissions**.

### 29. Why did Manager get a "403 Forbidden" error when trying to save or delete?
In the current `SecurityConfig.java`, several write endpoints list `SUPER_ADMIN`, `ADMIN`, `ACCOUNTANT`, or `OPERATOR`, omitting `MANAGER`. Until updated in code, users needing write access across all operational modules should use `ADMIN` (or `ACCOUNTANT`/`OPERATOR` for their respective modules).

### 30. Why can't I see System Settings or Audit Logs?
`System Settings` and `Audit Logs` are strictly locked to **`SUPER_ADMIN`** only—even `ADMIN` and `MANAGER` cannot view them (`app.component.ts:910-915`, `SecurityConfig.java:104-110`).

---

## F. Backups, Excel Import & System Troubleshooting

### 31. Why does Backup Restore say "Invalid backup file name. Only plain .sql filenames from the backup folder are allowed"?
For security, the UI Restore endpoint blocks folder paths (`/` or `\`) and non-`.sql` files. Place your `.sql` file directly inside `backups/` and select or type only the filename (e.g., `futane_backup_20261201.sql`).

### 32. Why did Excel Upload fail with "Only Excel spreadsheet files (.xlsx, .xls) are allowed" or "File size exceeds 10MB limit"?
Check that your file is saved as `.xlsx` or `.xls` (not `.csv`), is under **10 MB**, and uses the exact column headers expected by **Data Import**.

### 33. The page won't load at `http://localhost:4300` ("Connection Refused"). What do I do?
On Windows, run **`quick-start.bat`** (or `node scripts/lightweight-server.js 4300` and confirm backend is up at `http://127.0.0.1:8081/actuator/health`). If the laptop feels slow, run **`clean-processes.bat`** first.
