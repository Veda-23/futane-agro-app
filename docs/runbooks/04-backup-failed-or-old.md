# Runbook 04: Backup Failed or Old

## Symptoms
- `BACKUP_STALE` (`>26h`), `BACKUP_MISSING`, or `BACKUP_SHRUNK` alert.

## Steps
1. Check application logs for `ScheduledBackupService` errors and verify `pg_dump` is installed:
   ```powershell
   pg_dump --version
   ```
   Expected output: `pg_dump (PostgreSQL) 16.x`.
2. Run a manual backup immediately:
   ```powershell
   $env:PGPASSWORD="<DB_PASSWORD>"
   pg_dump -h 127.0.0.1 -p 5432 -U postgres -d futane_agro_db -F p -f backups\manual-$(Get-Date -Format 'yyyyMMdd-HHmmss').sql
   ```
3. Verify the file is non-empty and test-restorable to a scratch DB (see Runbook 05).
