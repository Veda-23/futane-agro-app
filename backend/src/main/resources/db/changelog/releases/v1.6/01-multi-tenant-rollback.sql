-- ============================================================================
-- Master Prompt #16 — Rollback Script for Shared-Schema Multi-Tenancy
-- Reverts 01-multi-tenant-expand.sql cleanly (restores single-tenant schema).
-- WARNING: Only run when no secondary tenants exist in production!
-- ============================================================================

-- 1. Restore single-tenant unique constraint on t_sys_doc_sequence
ALTER TABLE IF EXISTS t_sys_doc_sequence
    DROP CONSTRAINT IF EXISTS uk_doc_seq_tenant_type_fy;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = current_schema() AND table_name = 't_sys_doc_sequence'
    ) AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uk_doc_seq_type_fy'
    ) THEN
        ALTER TABLE t_sys_doc_sequence
            ADD CONSTRAINT uk_doc_seq_type_fy UNIQUE (doc_type, fy_code);
    END IF;
END $$;

-- 2. Drop tenant_id indexes and columns across all BaseEntity tables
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
            EXECUTE format('DROP INDEX IF EXISTS %I', 'idx_' || tbl || '_tenant_id');
            EXECUTE format('ALTER TABLE %I DROP COLUMN IF EXISTS tenant_id', tbl);
        END IF;
    END LOOP;
END $$;

-- 3. Default tenant row rollback (do not drop t_core_tenant if Master Client Hub owns it)
DELETE FROM t_core_tenant WHERE id = 'futane_agro_default';
