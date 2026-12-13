--liquibase formatted sql

--changeset futane:v1.4-03-adoption-analytics
CREATE TABLE IF NOT EXISTS adoption_event (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    event_date DATE NOT NULL DEFAULT CURRENT_DATE,
    event_type VARCHAR(48) NOT NULL,
    user_role VARCHAR(40) NOT NULL,
    screen_name VARCHAR(80) NOT NULL,
    field_name VARCHAR(80),
    duration_ms INT,
    success BOOLEAN NOT NULL DEFAULT TRUE,
    app_version VARCHAR(64)
);

CREATE INDEX IF NOT EXISTS idx_adoption_event_date ON adoption_event (event_date DESC);
CREATE INDEX IF NOT EXISTS idx_adoption_event_screen ON adoption_event (screen_name, event_type);

--rollback DROP TABLE IF EXISTS adoption_event;
