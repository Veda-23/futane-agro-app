#!/usr/bin/env bash
set -euo pipefail

# Nightly PostgreSQL pg_dump with retention for Futane Agro ERP
BACKUP_DIR="${ERP_BACKUP_DIR:-./backups}"
RETENTION_DAYS="${ERP_BACKUP_RETENTION_DAYS:-30}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-futane_erp_prod}"
DB_USER="${DB_USERNAME:-futane_app_user}"

mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/${DB_NAME}_backup_${STAMP}.sql"

export PGPASSWORD="${DB_PASSWORD:-}"
pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" --no-owner --no-acl -f "$OUT_FILE"

echo "[BACKUP] Created $OUT_FILE ($(wc -c < "$OUT_FILE") bytes)"
find "$BACKUP_DIR" -type f \( -name "*.sql" -o -name "*.sql.gz" \) -mtime +"$RETENTION_DAYS" -delete
echo "[BACKUP] Retention cleanup complete (>${RETENTION_DAYS} days pruned)."
