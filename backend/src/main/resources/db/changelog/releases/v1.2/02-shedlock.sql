-- liquibase formatted sql

-- changeset futaneagro:v1.2-2
-- comment: Distributed lock table for multi-instance scheduled task synchronization (ShedLock)

CREATE TABLE IF NOT EXISTS shedlock (
    name VARCHAR(64) NOT NULL,
    lock_until TIMESTAMP NOT NULL,
    locked_at TIMESTAMP NOT NULL,
    locked_by VARCHAR(255) NOT NULL,
    PRIMARY KEY (name)
);
