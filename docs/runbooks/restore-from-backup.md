# Runbook: Restore from Backup (`lite`)
1. Enable Read-Only Emergency Mode (`POST /api/admin/emergency-readonly` `{"enabled":true}`).
2. Verify integrity: `pg_restore --list backups/<file>.dump`.
3. If encrypted (`.zip.enc`), decrypt with external `ERP_BACKUP_KEY` into a temp folder and extract `uploads/` + `.dump`.
4. Run `scripts\standby-sync-and-restore.ps1 -BackupFile backups\<file>.dump`.
5. Run `scripts\restore-drill.ps1` / verify row counts & totals, then disable Read-Only Mode.
