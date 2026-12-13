# Runbook 05: Restore From Backup

## Golden Rule
**Always restore to a scratch database first and compare row counts before touching production.**

## Steps
1. Create a scratch database and restore the backup:
   ```powershell
   $env:PGPASSWORD="<DB_PASSWORD>"
   psql -h 127.0.0.1 -U postgres -c "DROP DATABASE IF EXISTS futane_scratch; CREATE DATABASE futane_scratch;"
   psql -h 127.0.0.1 -U postgres -d futane_scratch -v ON_ERROR_STOP=1 -f backups\<backup_file>.sql
   ```
2. Verify key table counts on `futane_scratch`:
   ```sql
   SELECT 't_sal_sales' AS tbl, COUNT(*) FROM t_sal_sales
   UNION ALL SELECT 't_fin_invoice', COUNT(*) FROM t_fin_invoice
   UNION ALL SELECT 't_pty_party', COUNT(*) FROM t_pty_party;
   ```
3. Stop application writes (enable Maintenance Mode or stop backend service), restore to target DB, restart backend, and record timestamp in `backups/.last_restore_test`:
   ```powershell
   (Get-Date).ToString("o") | Out-File -Encoding ascii backups\.last_restore_test
   ```
