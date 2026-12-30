-- ============================================================================
-- Master Prompt #16 — Part 1 / Part 5 Expand Migration: Shared-Schema Multi-Tenancy
-- Strategy: Discriminator column `tenant_id` across all BaseEntity tables.
-- Safe for existing single-company UAT/Prod: seeds `futane_agro_default` and
-- backfills every existing row before enforcing NOT NULL.
-- ============================================================================

-- 1. Ensure platform-level tenant registry matches Tenant.java (`t_core_tenant`)
CREATE TABLE IF NOT EXISTS t_core_tenant (
    id            VARCHAR(64)  PRIMARY KEY,
    slug          VARCHAR(100) NOT NULL UNIQUE,
    company_name  VARCHAR(160) NOT NULL,
    industry_id   VARCHAR(64)  NOT NULL DEFAULT 'agri_plastics',
    status        VARCHAR(24)  NOT NULL DEFAULT 'ACTIVE',
    domain        VARCHAR(200),
    primary_color VARCHAR(32)           DEFAULT '#0B6B50',
    notes         TEXT,
    is_active     BOOLEAN      NOT NULL DEFAULT true,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- 2. Seed default tenant for existing Futane Agro data (idempotent)
INSERT INTO t_core_tenant (id, slug, company_name, industry_id, status, primary_color, is_active, created_at, updated_at)
VALUES (
    'futane_agro_default',
    'futane-agro-default',
    'Futane Agro Industries Pvt. Ltd.',
    'agri_plastics',
    'ACTIVE',
    '#0B6B50',
    true,
    NOW(),
    NOW()
)
ON CONFLICT (id) DO NOTHING;

-- 3. Expand -> Backfill -> Enforce NOT NULL -> Index on every BaseEntity table
DO $$
DECLARE
    tbl TEXT;
    tables TEXT[] := ARRAY[
        't_branches',
        't_core_role_permissions',
        't_core_team',
        't_core_user',
        't_crm_party',
        't_crm_vendor',
        't_fin_expense',
        't_fin_invoice',
        't_fin_payment',
        't_fin_transaction',
        't_hr_driver',
        't_hr_employee',
        't_hr_salary',
        't_inv_inventory',
        't_inv_raw_lot',
        't_inv_raw_material',
        't_inv_stock_movement',
        't_log_dispatch',
        't_log_dispatch_batch',
        't_log_transport',
        't_ord_customer_orders',
        't_ord_order_items',
        't_ord_tracking_events',
        't_p2p_debit_note',
        't_p2p_grn',
        't_p2p_grn_line',
        't_p2p_payment_allocation',
        't_p2p_po_amendment',
        't_p2p_po_line',
        't_p2p_purchase_order',
        't_p2p_qc_template',
        't_p2p_vendor_bill',
        't_p2p_vendor_bill_line',
        't_p2p_vendor_payment',
        't_p2p_vendor_price_history',
        't_prd_bom',
        't_prd_breakdown',
        't_prd_fg_batch',
        't_prd_machine_master',
        't_prd_ppd',
        't_prd_ppd_lot_issue',
        't_prd_ppm',
        't_sal_sales',
        't_sal_sales_batch',
        't_stock_transfers',
        't_sys_custom_field_def',
        't_sys_custom_field_val',
        't_sys_doc_sequence',
        't_sys_feature_flags',
        't_sys_paper_form_registry',
        't_sys_restore_drill_log',
        't_sys_settings'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables LOOP
        IF EXISTS (
            SELECT 1 FROM information_schema.tables
            WHERE table_schema = current_schema() AND table_name = tbl
        ) THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64)', tbl);
            EXECUTE format('UPDATE %I SET tenant_id = %L WHERE tenant_id IS NULL', tbl, 'futane_agro_default');
            EXECUTE format('ALTER TABLE %I ALTER COLUMN tenant_id SET DEFAULT %L', tbl, 'futane_agro_default');
            EXECUTE format('ALTER TABLE %I ALTER COLUMN tenant_id SET NOT NULL', tbl);
            EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I (tenant_id)', 'idx_' || tbl || '_tenant_id', tbl);
        END IF;
    END LOOP;
END $$;

-- 4. Scope document sequence uniqueness per (tenant_id, doc_type, fy_code)
ALTER TABLE IF EXISTS t_sys_doc_sequence
    DROP CONSTRAINT IF EXISTS uk_doc_seq_type_fy;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = current_schema() AND table_name = 't_sys_doc_sequence'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uk_doc_seq_tenant_type_fy'
    ) THEN
        ALTER TABLE t_sys_doc_sequence
            ADD CONSTRAINT uk_doc_seq_tenant_type_fy UNIQUE (tenant_id, doc_type, fy_code);
    END IF;
END $$;
