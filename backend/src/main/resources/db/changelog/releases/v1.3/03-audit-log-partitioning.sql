-- liquibase formatted sql

-- changeset futaneagro:v1.3-3
-- comment: Monthly range-partitioning migration template and retention detachment procedure for audit_log

-- Procedure to safely detach and drop partitions older than the regulatory retention window
CREATE OR REPLACE FUNCTION purge_audit_log_partition(partition_name TEXT) 
RETURNS VOID AS $$
BEGIN
    EXECUTE format('ALTER TABLE IF EXISTS audit_log DETACH PARTITION %I CONCURRENTLY;', partition_name);
    EXECUTE format('DROP TABLE IF EXISTS %I;', partition_name);
END;
$$ LANGUAGE plpgsql;
