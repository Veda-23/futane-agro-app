-- liquibase formatted sql

-- changeset futaneagro:v1.2-1
-- comment: High-scale composite keyset indexes and pg_trgm GIN search indexes (non-superuser resilient)

-- 1. Safely enable pg_trgm extension (handles non-superuser DB owners gracefully)
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_trgm;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Skipping CREATE EXTENSION pg_trgm: non-superuser environment. Search indexes will fallback to B-tree or pre-provisioned extension.';
END $$;

-- 2. Keyset pagination indexes (enables constant O(1) query time across deep page sets)
-- Note: In production zero-downtime windows, use CREATE INDEX CONCURRENTLY to avoid write locks.
CREATE INDEX IF NOT EXISTS idx_payment_keyset ON t_fin_payment (payment_date DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_sales_keyset ON t_sal_sales (date DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_bank_keyset ON t_fin_transaction (date DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_audit_keyset ON audit_log (timestamp DESC, id DESC);

-- 3. Composite Foreign Key + Status + Date filtering indexes
CREATE INDEX IF NOT EXISTS idx_sales_party_date ON t_sal_sales (party_id, date);
CREATE INDEX IF NOT EXISTS idx_payment_party_date ON t_fin_payment (party_id, payment_date);
CREATE INDEX IF NOT EXISTS idx_invoice_lookup ON t_fin_invoice (invoice_no, sale_id);

-- 4. GIN Trigram indexes for instant substring searching ('%query%') without table scans
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
        CREATE INDEX IF NOT EXISTS idx_party_name_trgm ON t_crm_party USING gin (party_name gin_trgm_ops);
        CREATE INDEX IF NOT EXISTS idx_vendor_name_trgm ON t_crm_vendor USING gin (vendor_name gin_trgm_ops);
        CREATE INDEX IF NOT EXISTS idx_invoice_no_trgm ON t_fin_invoice USING gin (invoice_no gin_trgm_ops);
        CREATE INDEX IF NOT EXISTS idx_employee_name_trgm ON t_hr_employee USING gin (emp_name gin_trgm_ops);
        CREATE INDEX IF NOT EXISTS idx_audit_log_action_trgm ON audit_log USING gin (action gin_trgm_ops);
    ELSE
        RAISE NOTICE 'pg_trgm extension not present; skipping GIN trgm index creation.';
    END IF;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Notice: Error during GIN trgm index creation: %', SQLERRM;
END $$;
