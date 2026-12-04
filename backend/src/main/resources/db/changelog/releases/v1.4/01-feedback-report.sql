--liquibase formatted sql

--changeset futane:v1.4-01-feedback-report
CREATE TABLE IF NOT EXISTS feedback_report (
    id BIGSERIAL PRIMARY KEY,
    reference_no VARCHAR(32) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    user_id VARCHAR(64),
    username VARCHAR(120),
    user_role VARCHAR(40),
    screen_name VARCHAR(120),
    route_path VARCHAR(255),
    module_name VARCHAR(80),
    app_version VARCHAR(64),
    browser_info VARCHAR(255),
    screen_size VARCHAR(40),
    language VARCHAR(16),
    client_time_tz VARCHAR(120),
    severity VARCHAR(16) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'NEW',
    fixed_in_version VARCHAR(64),
    what_doing TEXT NOT NULL,
    what_happened TEXT NOT NULL,
    what_expected TEXT,
    correlation_id VARCHAR(64),
    api_calls_json TEXT,
    console_errors_json TEXT,
    screenshot_data_url TEXT,
    github_issue_number INT,
    github_issue_url VARCHAR(500),
    triage_notes TEXT,
    assigned_to VARCHAR(120)
);

CREATE INDEX IF NOT EXISTS idx_feedback_report_status ON feedback_report (status);
CREATE INDEX IF NOT EXISTS idx_feedback_report_severity ON feedback_report (severity);
CREATE INDEX IF NOT EXISTS idx_feedback_report_correlation ON feedback_report (correlation_id);
CREATE INDEX IF NOT EXISTS idx_feedback_report_created ON feedback_report (created_at DESC);

--rollback DROP TABLE IF EXISTS feedback_report;
