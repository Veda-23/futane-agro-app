# Futane Agro ERP — One-Page Admin Runbook

## 1. Manual & Nightly Database Backup
- **Automated**: Spring Boot `ScheduledBackupService` runs `pg_dump` nightly at **23:30** into `ERP_BACKUP_DIR` (`backups/`) and prunes files older than `ERP_BACKUP_RETENTION_DAYS` (30 days).
- **Linux Cron Alternative**:
  ```bash
  30 23 * * * /opt/futane-agro-app/scripts/backup-postgres-nightly.sh >> /var/log/futane-backup.log 2>&1
  ```
- **On-Demand UI**: Log in as `SUPER_ADMIN` -> **System Settings -> Backup & Restore -> Create Backup**.

## 2. Database Restore (One-Command)
- **Windows (PowerShell)**:
  ```powershell
  $env:DB_PASSWORD="<your_db_password>"
  powershell -ExecutionPolicy Bypass -File scripts/restore-postgres.ps1 -BackupFile backups\<file>.sql -TargetDb futane_erp_prod
  ```
- **Linux / Docker**:
  ```bash
  DB_PASSWORD="<your_db_password>" ./scripts/restore-postgres.sh backups/<file>.sql futane_erp_prod
  ```
- **UI**: **System Settings -> Backup & Restore**, select a `.sql` filename from the list and click **Restore** (strictly validated against the `backups/` directory).

## 3. Password Reset (Admin & User Self-Service)
- **Force User Password Reset (SUPER_ADMIN)**:
  1. Go to **System Settings -> Teams & Users**.
  2. Click **Reset Password** next to the user; enter a temporary password (the user is flagged `forcePasswordChange = true` and must change it on next login).
- **Emergency SUPER_ADMIN Password Reset (DB CLI)**:
  Generate a new BCrypt hash (cost 10) and update `t_core_user`:
  ```sql
  UPDATE t_core_user
  SET password = '<bcrypt_hash>', force_password_change = true, account_locked = false, failed_attempts = 0
  WHERE username = 'SUPER_ADMIN';
  ```

## 4. Adding Users & Assigning Roles
1. Log in as `SUPER_ADMIN` -> **System Settings -> Teams & Users -> Invite / Add User**.
2. Enter Full Name, Username, Email, Mobile Number, Team, and Role (`ADMIN`, `MANAGER`, `ACCOUNTANT`, `OPERATOR`, or `VIEWER`).
3. Share the temporary password securely; the user will be prompted to set a personal password on first login.
