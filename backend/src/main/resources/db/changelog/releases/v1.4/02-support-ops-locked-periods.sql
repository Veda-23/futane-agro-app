--liquibase formatted sql

--changeset futane:v1.4-02-support-ops-locked-periods
CREATE TABLE IF NOT EXISTS correction_backup (
    id BIGSERIAL PRIMARY KEY,
    issue_no VARCHAR(64) NOT NULL,
    script_name VARCHAR(255) NOT NULL,
    table_name VARCHAR(120) NOT NULL,
    record_id VARCHAR(128) NOT NULL,
    before_row_json TEXT NOT NULL,
    after_row_json TEXT,
    approved_by VARCHAR(120) NOT NULL,
    executed_by VARCHAR(120) NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_correction_backup_issue ON correction_backup (issue_no);

CREATE TABLE IF NOT EXISTS locked_period (
    id BIGSERIAL PRIMARY KEY,
    period_name VARCHAR(100) NOT NULL,
    module_name VARCHAR(80) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'CLOSED',
    closed_by VARCHAR(120),
    closed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reopen_reason TEXT,
    reopened_by VARCHAR(120),
    reopened_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_locked_period_module_dates ON locked_period (module_name, status, start_date, end_date);

ALTER TABLE t_core_user ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
ALTER TABLE t_core_user ADD COLUMN IF NOT EXISTS approved_by VARCHAR(120);
ALTER TABLE t_core_user ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

--rollback ALTER TABLE t_core_user DROP COLUMN IF EXISTS approved_at; ALTER TABLE t_core_user DROP COLUMN IF EXISTS approved_by; ALTER TABLE t_core_user DROP COLUMN IF EXISTS last_login_at; DROP TABLE IF EXISTS locked_period; DROP TABLE IF EXISTS correction_backup;
