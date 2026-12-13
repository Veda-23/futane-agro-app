--liquibase formatted sql
--changeset futane-erp:v1.5-p2p-traceability-expand
-- Expand-only schema additions for Procure-to-Pay (P2P) & End-to-End Traceability.

ALTER TABLE t_crm_vendor ADD COLUMN IF NOT EXISTS gst_hash VARCHAR(64);
ALTER TABLE t_crm_vendor ADD COLUMN IF NOT EXISTS payment_terms_days INTEGER;
ALTER TABLE t_crm_vendor ADD COLUMN IF NOT EXISTS status VARCHAR(20);
ALTER TABLE t_crm_vendor ADD COLUMN IF NOT EXISTS preferred_materials TEXT;
CREATE INDEX IF NOT EXISTS idx_vendor_gst_hash ON t_crm_vendor (gst_hash);

ALTER TABLE t_inv_stock_movement ADD COLUMN IF NOT EXISTS lot_id CHAR(36);
ALTER TABLE t_inv_stock_movement ADD COLUMN IF NOT EXISTS approved_by CHAR(36);
ALTER TABLE t_inv_stock_movement ADD COLUMN IF NOT EXISTS unit_cost NUMERIC(12,2);

CREATE TABLE IF NOT EXISTS t_sys_doc_sequence (
    id CHAR(36) PRIMARY KEY,
    created_at TIMESTAMP,
    created_by CHAR(36),
    deleted_by VARCHAR(100),
    deleted_date TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    is_deleted BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMP,
    updated_by CHAR(36),
    version INTEGER,
    doc_type VARCHAR(20) NOT NULL,
    fy_code VARCHAR(16) NOT NULL,
    next_val BIGINT NOT NULL DEFAULT 1,
    CONSTRAINT uk_doc_seq_type_fy UNIQUE (doc_type, fy_code)
);
