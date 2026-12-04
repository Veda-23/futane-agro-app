# Futane Agro ERP — Super Admin Operations Runbook

> **Role Required:** `SUPER_ADMIN` (only role with access to **Administration → System Settings** and **Administration → Audit Logs**).

---

## 1. Add or Disable a User (`Teams & Users`)
1. Log in as `SUPER_ADMIN` → **Administration → System Settings → Teams & Users**.
2. **Add User**: Click **Invite / Add User**, enter **Full Name**, **Username** (min 3 chars, letters/numbers/`.`/`_`), **Email**, **Mobile**, **Team**, and **Role** (`ADMIN`, `MANAGER`, `ACCOUNTANT`, `OPERATOR`, or `VIEWER`).
3. Share the temporary password securely; the user is flagged `forcePasswordChange = true` and must set a personal password on first login.
4. **Disable / Lock User**: In **Teams & Users**, toggle user status to `DISABLED` (or lock account) to immediately revoke future logins.

---

## 2. Reset a User Password (and Unlock 5-Attempt Lockout)
- **Via UI (Standard)**:
  1. Go to **Administration → System Settings → Teams & Users**.
  2. Click **Reset Password** next to the user and enter a new temporary password (minimum 8 characters, at least 1 letter + 1 digit/special character).
  3. This automatically clears `failedAttempts = 0`, sets `accountLocked = false`, and enforces password change on next login.
- **Emergency `SUPER_ADMIN` Reset (Database CLI)**:
  Generate a BCrypt hash (cost 10) and run in `psql`:
  ```sql
  UPDATE t_core_user
  SET password = '<bcrypt_hash>', force_password_change = true, account_locked = false, failed_attempts = 0
  WHERE username = 'SUPER_ADMIN';
  ```

---

## 3. Change a User's Role & Customize Module Permissions
1. **Change Role**: Go to **System Settings → Teams & Users**, select the new role (`ADMIN`, `MANAGER`, `ACCOUNTANT`, `OPERATOR`, `VIEWER`) from the user's role dropdown (`updateUserRole`).
   - *Note:* Only `ADMIN` and `SUPER_ADMIN` can delete records (`canDelete()`). In current `SecurityConfig.java`, `MANAGER` does not have write access on several `/api/**` endpoints—assign `ADMIN` if full operational write access is needed.
2. **Customize Module Matrix**: Go to **System Settings → Role Permissions** to toggle module `View` / `Edit` permissions per role. (System blocks modifying `SUPER_ADMIN` permissions.)

---

## 4. Run & Test a Database Backup
- **Automated Nightly**: `ScheduledBackupService` runs `pg_dump` nightly at **23:30** into `ERP_BACKUP_DIR` (`backups/`) and prunes files older than `ERP_BACKUP_RETENTION_DAYS` (`30` days).
- **Manual UI Backup**: **System Settings → Backup & Restore → Create Backup**.
- **Windows CLI Snapshot**: Run `backup-database-now.bat` (creates `.sql` + SHA-256 checksum).
- **Linux Cron**:
  ```bash
  30 23 * * * /opt/futane-agro-app/scripts/backup-postgres-nightly.sh >> /var/log/futane-backup.log 2>&1
  ```
- **Monthly Restore Test (Mandatory)**: At least once a month, restore the latest `.sql` into a clean temporary database (`futane_erp_restore_test`) and confirm row counts match `v_executive_sales_summary` and `t_core_user`.

---

## 5. Restore from Backup
- **Via UI**: **System Settings → Backup & Restore**, choose a plain `.sql` filename from `backups/` (paths with `/` or `\` are rejected for security), and click **Restore**.
- **Windows PowerShell**:
  ```powershell
  $env:DB_PASSWORD="<your_db_password>"
  powershell -ExecutionPolicy Bypass -File scripts/restore-postgres.ps1 -BackupFile backups\<file>.sql -TargetDb futane_erp_prod
  ```
- **Linux / Docker**:
  ```bash
  DB_PASSWORD="<your_db_password>" ./scripts/restore-postgres.sh backups/<file>.sql futane_erp_prod
  ```

---

## 6. Check System Health (Governance Screen & Actuator)
1. **In-App Governance / System Health**:
   - Click the **Telemetry / Pulse icon** in the top header or open **Administration → System Settings → Governance / System Health**.
   - Check: Database status (`UP`), JVM heap usage (`<= 384–512 MB` ceiling), HikariCP active connections (`<= 8`), and recent API latency/errors.
2. **Audit Logs**: Open **Administration → Audit Logs** to inspect who created/modified/deleted sensitive records (`Old Value → New Value`).
3. **Actuator Endpoint** (internal port `8082` in prod, `8081` in local lite):
   ```bash
   curl -s http://127.0.0.1:8081/actuator/health
   # Expected: {"status":"UP"}
   ```

---

## 7. When to Restart Services
Restart services **only** when:
- **Frontend/Backend shows `Connection Refused` or `502 Bad Gateway`**: Run `clean-processes.bat` then `quick-start.bat` (Windows) or `docker compose -f docker-compose.prod.yml restart backend-prod frontend-prod` (Docker).
- **8 GB Laptop RAM drops below 1 GB free / UI lags**: Run `clean-processes.bat` to clear orphaned Java/Node processes, then restart via `quick-start.bat`.
- **After editing `.env` or TLS certificates**: Restart the affected container (`docker compose -f docker-compose.prod.yml up -d`).
- **Never** restart PostgreSQL abruptly during an active backup or restore; wait for the `.sql` operation to finish.
