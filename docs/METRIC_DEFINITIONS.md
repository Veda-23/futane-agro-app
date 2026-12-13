# Futane Agro ERP — Canonical Metric Definitions

> **Version:** `v2.0` | **Timezone:** `Asia/Kolkata` | **Financial Year:** `1 April – 31 March` | **Formatting:** Indian (`en-IN`, Lakhs/Crores)
> All UI screens, exports, email/WhatsApp digests, and APIs MUST read these metrics from `MetricsService` (`reporting.*` schema). No frontend component may compute its own totals.

---

## 1. Revenue, Collections & Receivables (Owner: Finance)

| Metric | Plain-English Meaning | Canonical Formula | Source (`reporting.*` / `public.*`) | Grain / Time Basis | Tax & Returns Treatment | Unit |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Sales (Net of GST)** | Core product revenue excluding GST | `SUM(net_sales)` (`total_amount - COALESCE(cgst,0) - COALESCE(sgst,0)`) | `reporting.v_fact_sales_daily` (`t_sal_sales`) | Invoice / Day / Month (`date`) | **Excludes GST** | `₹` |
| **Sales (Incl. GST)** | Gross invoice value billed | `SUM(gross_sales)` (`total_amount`) | `reporting.v_fact_sales_daily` (`t_sal_sales`) | Invoice / Day / Month (`date`) | **Includes GST** | `₹` |
| **Collections** | Cash/Bank/UPI received from customers | `SUM(amount_collected)` | `reporting.v_fact_payments_daily` (`t_fin_payment`) | Payment / Day / Month (`payment_date`) | Gross receipts incl. on-account | `₹` |
| **Outstanding Receivables** | Unpaid customer invoice balances | `SUM(remaining)` | `t_sal_sales.remaining` | Invoice / Party | Includes GST | `₹` |
| **Receivables Aging (0-30, 31-60, 61-90, 90+)** | Overdue buckets by days past due | `CURRENT_DATE - (date + credit_days)` (default 30d) | `t_sal_sales`, `t_crm_party` | Invoice (`due_date` / `date + 30d`) | Includes GST | `₹` |
| **Collection Efficiency** | Share of period billing collected | `(Collections / Sales Incl. GST) * 100` | `v_fact_payments_daily`, `v_fact_sales_daily` | Month / FY | Gross (incl. GST) | `%` |
| **DSO (Days Sales Outstanding)** | Avg days to collect receivables | `(Ending Receivables / Trailing 90d Gross Sales) * 90` | `t_sal_sales` | Rolling 90d | Gross (incl. GST) | `Days` |
| **Top Customers & Concentration** | Top 10 buyers & % share of net sales | `Party Net Sales / Total Net Sales * 100` | `v_fact_sales_daily`, `dim_party` | Party / Period | Net of GST | `₹`, `%` |

---

## 2. Production, Quality & Energy (Owner: Production)

| Metric | Plain-English Meaning | Canonical Formula | Source | Grain / Time Basis | Unit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Production Output** | Good vs total crates moulded | `SUM(good_crates)`, `SUM(total_crates)` | `reporting.v_fact_production_daily` (`t_prd_ppd`) | Shift / Day (`date`) | `Crates` |
| **Rejection %** | Share of moulded crates rejected | `(SUM(rejected_crates) / SUM(total_crates)) * 100` | `reporting.v_fact_production_daily` | Shift / Day (`date`) | `%` |
| **Yield (Shift)** | Good output % per shift | `(SUM(good_crates) / SUM(total_crates)) * 100` | `reporting.v_fact_production_daily` | Shift (`date`) | `%` |
| **OEE** | Overall Equipment Effectiveness | `Availability * Performance * Quality` (`computable=false` if inputs missing) | `t_prd_ppd`, `t_prd_breakdown`, `t_prd_machine_master`, `t_sys_settings` | Day / Month | `%` |
| **Downtime** | Breakdown minutes lost | `SUM(downtime)` | `t_prd_breakdown` | Breakdown / Machine (`date`) | `Minutes` |
| **kg per Crate** | Raw material consumed per good crate | `SUM(material_consumed_kg) / SUM(good_crates)` | `reporting.v_fact_production_daily` | Day / Crate Type | `kg/crate` |
| **Electricity Units & Cost / Crate** | Power intensity & cost per crate | `SUM(electricity_units) / SUM(crates_produced)`, `SUM(electricity_bill) / SUM(crates_produced)` | `reporting.v_fact_ppm_monthly` (`t_prd_ppm`) | Month (`month, year`) | `kWh/crate`, `₹/crate` |

---

## 3. Inventory, Finance & HR (Owners: Supply Chain, Finance, HR)

| Metric | Plain-English Meaning | Canonical Formula | Source | Notes | Unit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Raw Material Consumption & Days of Cover** | 30d rolling burn & stock runway | `Available Kg / Avg Daily Burn Kg (30d)` | `t_inv_stock_movement`, `t_inv_raw_material` | `"No usage data"` if burn = 0; `"<1 day"` if `<1` | `kg`, `Days` |
| **Stock Value** | Raw material lot valuation | `SUM(remaining_qty_kg * COALESCE(unit_cost, 0))` | `t_inv_raw_lot` / `t_inv_raw_material` | Excludes recoverable GST | `₹` |
| **Expenses by Category** | Operating expenses grouped by category | `SUM(amount)` by `category` | `reporting.v_fact_expenses_monthly` (`t_fin_expense`) | Gross recorded | `₹` |
| **Gross Margin & Net Profit** | **Accrual** vs **Cash** explicitly labelled | **Accrual:** `Net Sales - (RM + Elec + Accrued Salaries + OpEx)`<br>**Cash:** `Collections - (Bank Debits + Paid Salaries + Cash OpEx)` | `v_fact_sales_daily`, `t_inv_raw_material`, `t_prd_ppm`, `t_hr_salary`, `t_fin_expense`, `t_fin_transaction` | Excludes GST on revenue | `₹`, `%` |
| **Payroll Cost per Crate** | Labour cost per moulded crate | `SUM(salary_amount) / SUM(crates_produced)` | `reporting.v_fact_payroll_monthly`, `reporting.v_fact_ppm_monthly` | Restricted to HR/Owner/Accountant | `₹/crate` |
| **Payables & Vendor Aging** | Unpaid vendor bills & aging | `SUM(total_amount - paid_amount)` by `due_date` | `t_p2p_vendor_bill`, `t_p2p_vendor_payment`, `t_p2p_debit_note` | Gated by `p2p_procurement_enabled` | `₹` |
