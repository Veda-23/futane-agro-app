--liquibase formatted sql
--changeset futane-erp:v1.5-bi-reporting-schema
-- Creates the PII-masked reporting schema, dimensions, views (lite), and performance indexes.

CREATE SCHEMA IF NOT EXISTS reporting;

-- Performance indexes on transactional tables for <1.5s p95 dashboard queries
CREATE INDEX IF NOT EXISTS idx_sal_active_date ON t_sal_sales (is_active, is_deleted, date);
CREATE INDEX IF NOT EXISTS idx_pay_active_date ON t_fin_payment (is_active, is_deleted, payment_date);
CREATE INDEX IF NOT EXISTS idx_ppd_active_date ON t_prd_ppd (is_active, is_deleted, date);
CREATE INDEX IF NOT EXISTS idx_exp_active_date ON t_fin_expense (is_active, is_deleted, date);

-- Refresh & reconciliation metadata table
CREATE TABLE IF NOT EXISTS reporting.refresh_metadata (
    id VARCHAR(64) PRIMARY KEY,
    last_refreshed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reconciled BOOLEAN NOT NULL DEFAULT TRUE,
    reconciliation_notes TEXT
);

INSERT INTO reporting.refresh_metadata (id, last_refreshed_at, reconciled, reconciliation_notes)
VALUES ('GLOBAL', NOW(), TRUE, 'Initial schema creation')
ON CONFLICT (id) DO NOTHING;

-- Date dimension (Indian Financial Year: April 1 to March 31)
CREATE TABLE IF NOT EXISTS reporting.dim_date (
    date_key DATE PRIMARY KEY,
    cal_year INTEGER NOT NULL,
    cal_month INTEGER NOT NULL,
    fy_code VARCHAR(10) NOT NULL,
    fiscal_month INTEGER NOT NULL,
    fiscal_quarter INTEGER NOT NULL
);

INSERT INTO reporting.dim_date (date_key, cal_year, cal_month, fy_code, fiscal_month, fiscal_quarter)
SELECT
    d::date AS date_key,
    EXTRACT(YEAR FROM d)::int AS cal_year,
    EXTRACT(MONTH FROM d)::int AS cal_month,
    CASE WHEN EXTRACT(MONTH FROM d) >= 4
         THEN 'FY' || LPAD((EXTRACT(YEAR FROM d)::int % 100)::text, 2, '0') || '-' || LPAD(((EXTRACT(YEAR FROM d)::int + 1) % 100)::text, 2, '0')
         ELSE 'FY' || LPAD(((EXTRACT(YEAR FROM d)::int - 1) % 100)::text, 2, '0') || '-' || LPAD((EXTRACT(YEAR FROM d)::int % 100)::text, 2, '0')
    END AS fy_code,
    CASE WHEN EXTRACT(MONTH FROM d) >= 4 THEN EXTRACT(MONTH FROM d)::int - 3 ELSE EXTRACT(MONTH FROM d)::int + 9 END AS fiscal_month,
    CASE WHEN EXTRACT(MONTH FROM d) BETWEEN 4 AND 6 THEN 1
         WHEN EXTRACT(MONTH FROM d) BETWEEN 7 AND 9 THEN 2
         WHEN EXTRACT(MONTH FROM d) BETWEEN 10 AND 12 THEN 3
         ELSE 4 END AS fiscal_quarter
FROM generate_series('2022-04-01'::date, '2029-03-31'::date, '1 day'::interval) AS d
ON CONFLICT (date_key) DO NOTHING;

-- PII-masked dimension views (never expose Aadhaar, bank accounts, mobile, or street addresses)
CREATE OR REPLACE VIEW reporting.dim_party AS
SELECT
    id AS party_id,
    party_name,
    (gst_number IS NOT NULL AND TRIM(gst_number) <> '') AS has_gstin
FROM t_crm_party
WHERE COALESCE(is_active, true) = true AND COALESCE(is_deleted, false) = false;

CREATE OR REPLACE VIEW reporting.dim_employee AS
SELECT
    id AS emp_id,
    designation,
    department,
    joining_date
FROM t_hr_employee
WHERE COALESCE(is_active, true) = true AND COALESCE(is_deleted, false) = false;

CREATE OR REPLACE VIEW reporting.dim_vendor AS
SELECT
    id AS vendor_id,
    vendor_name,
    payment_terms_days,
    COALESCE(status, 'ACTIVE') AS status
FROM t_crm_vendor
WHERE COALESCE(is_active, true) = true AND COALESCE(is_deleted, false) = false;

CREATE OR REPLACE VIEW reporting.dim_machine AS
SELECT
    id AS machine_id,
    machine_code,
    machine_name,
    COALESCE(asset_type, 'MOULDING_MACHINE') AS asset_type,
    capacity_per_hour,
    status
FROM t_prd_machine_master
WHERE COALESCE(is_active, true) = true AND COALESCE(is_deleted, false) = false;

-- Daily & Monthly Fact Views (lite profile; scale can materialize these)
CREATE OR REPLACE VIEW reporting.v_fact_sales_daily AS
SELECT
    s.date AS date_key,
    s.party_id,
    s.crate_type,
    COUNT(*) AS invoice_count,
    COALESCE(SUM(s.quantity), 0) AS qty_sold,
    COALESCE(SUM(s.total_amount - COALESCE(s.cgst, 0) - COALESCE(s.sgst, 0)), 0) AS net_sales,
    COALESCE(SUM(COALESCE(s.cgst, 0) + COALESCE(s.sgst, 0)), 0) AS gst_amount,
    COALESCE(SUM(s.total_amount), 0) AS gross_sales,
    COALESCE(SUM(s.remaining), 0) AS remaining_amount
FROM t_sal_sales s
WHERE COALESCE(s.is_active, true) = true AND COALESCE(s.is_deleted, false) = false
GROUP BY s.date, s.party_id, s.crate_type;

CREATE OR REPLACE VIEW reporting.v_fact_payments_daily AS
SELECT
    p.payment_date AS date_key,
    p.party_id,
    p.payment_mode,
    COUNT(*) AS payment_count,
    COALESCE(SUM(p.amount_received), 0) AS amount_collected
FROM t_fin_payment p
WHERE COALESCE(p.is_active, true) = true AND COALESCE(p.is_deleted, false) = false
GROUP BY p.payment_date, p.party_id, p.payment_mode;

CREATE OR REPLACE VIEW reporting.v_fact_production_daily AS
SELECT
    p.date AS date_key,
    p.crate_type,
    COALESCE(p.shift, 'Unassigned') AS shift,
    COALESCE(SUM(p.total_production), 0) AS total_crates,
    COALESCE(SUM(p.successful), 0) AS good_crates,
    COALESCE(SUM(p.rejected), 0) AS rejected_crates,
    COALESCE(SUM(COALESCE(p.material_consumed_kg, 0)), 0) AS material_consumed_kg,
    COALESCE(SUM(COALESCE(p.wastage_kg, 0)), 0) AS wastage_kg
FROM t_prd_ppd p
WHERE COALESCE(p.is_active, true) = true AND COALESCE(p.is_deleted, false) = false
GROUP BY p.date, p.crate_type, COALESCE(p.shift, 'Unassigned');

CREATE OR REPLACE VIEW reporting.v_fact_expenses_monthly AS
SELECT
    EXTRACT(YEAR FROM e.date)::int AS cal_year,
    EXTRACT(MONTH FROM e.date)::int AS cal_month,
    e.category,
    COALESCE(SUM(e.amount), 0) AS expense_amount
FROM t_fin_expense e
WHERE COALESCE(e.is_active, true) = true AND COALESCE(e.is_deleted, false) = false
GROUP BY EXTRACT(YEAR FROM e.date)::int, EXTRACT(MONTH FROM e.date)::int, e.category;

CREATE OR REPLACE VIEW reporting.v_fact_payroll_monthly AS
SELECT
    s.year AS cal_year,
    s.month AS cal_month,
    COALESCE(SUM(s.salary_amount), 0) AS total_salary,
    COALESCE(SUM(s.salary_amount) FILTER (WHERE LOWER(COALESCE(s.status, '')) = 'paid'), 0) AS paid_salary,
    COALESCE(SUM(s.salary_amount) FILTER (WHERE LOWER(COALESCE(s.status, '')) <> 'paid'), 0) AS pending_salary
FROM t_hr_salary s
WHERE COALESCE(s.is_active, true) = true AND COALESCE(s.is_deleted, false) = false
GROUP BY s.year, s.month;

CREATE OR REPLACE VIEW reporting.v_fact_ppm_monthly AS
SELECT
    m.year AS cal_year,
    m.month AS cal_month,
    COALESCE(SUM(m.crates_produced), 0) AS crates_produced,
    COALESCE(SUM(m.electricity_units), 0) AS electricity_units,
    COALESCE(SUM(m.electricity_bill), 0) AS electricity_bill
FROM t_prd_ppm m
WHERE COALESCE(m.is_active, true) = true AND COALESCE(m.is_deleted, false) = false
GROUP BY m.year, m.month;

