-- liquibase formatted sql

-- changeset futaneagro:v1.3-2
-- comment: Materialized view for fast executive dashboard & financial monthly summaries

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_monthly_sales_summary AS
SELECT 
    EXTRACT(YEAR FROM date)::INTEGER AS summary_year,
    EXTRACT(MONTH FROM date)::INTEGER AS summary_month,
    COUNT(id) AS total_orders,
    COALESCE(SUM(quantity), 0) AS total_units_sold,
    COALESCE(SUM(total_amount), 0) AS gross_sales_turnover,
    COALESCE(SUM(paid), 0) AS total_amount_collected,
    COALESCE(SUM(remaining), 0) AS outstanding_receivables,
    COALESCE(SUM(cgst + sgst), 0) AS total_gst_liability
FROM t_sal_sales
WHERE is_active = true AND is_deleted = false
GROUP BY EXTRACT(YEAR FROM date), EXTRACT(MONTH FROM date);

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_monthly_sales_ym ON mv_monthly_sales_summary (summary_year, summary_month);
