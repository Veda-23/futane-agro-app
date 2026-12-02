#!/usr/bin/env bash
set -euo pipefail

# One-command PostgreSQL restore script for Futane Agro ERP
# Usage: ./scripts/restore-postgres.sh <backup_file.sql> [target_db]

BACKUP_FILE="${1:-}"
TARGET_DB="${2:-${DB_NAME:-}}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USERNAME:-futane_app_user}"

if [[ -z "$BACKUP_FILE" || ! -f "$BACKUP_FILE" ]]; then
  echo "ERROR: Valid backup file path required. Usage: $0 <backup.sql> [target_db]" >&2
  exit 1
fi

if [[ -z "$TARGET_DB" ]]; then
  echo "ERROR: TARGET_DB or DB_NAME must be set." >&2
  exit 1
fi

export PGPASSWORD="${DB_PASSWORD:-}"
echo "[RESTORE] Restoring '$BACKUP_FILE' into '$TARGET_DB' on ${DB_HOST}:${DB_PORT}..."
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$TARGET_DB" -v ON_ERROR_STOP=1 -f "$BACKUP_FILE"
echo "[RESTORE] SUCCESS: Database '$TARGET_DB' restored cleanly."
