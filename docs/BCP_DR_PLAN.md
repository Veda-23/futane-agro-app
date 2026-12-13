 # Futane Agro ERP — Business Continuity & Disaster Recovery (BCP/DR) Plan

> **Profiles Supported:** `lite` (Single Windows 11 Machine, 8 GB RAM) & `scale` (Clustered Linux/OCI with Streaming Replica + WAL Archiving)

---

## 1. Recovery Objectives (Owner Sign-Off Required)

| Scenario | Target RPO (Max Data Loss) | Target RTO (Max Downtime) | Owner Sign-Off |
| :--- | :---: | :---: | :---: |
| **Power / UPS Failure (`lite`)** | `____` minutes | `____` minutes | `[ ]` |
| **Primary Laptop / SSD Failure (`lite` Standby)** | `____` hours (24h w/ nightly dump) | `____` minutes | `[ ]` |
| **Accidental Data Deletion / Bad Import (`scale` PITR)** | `____` minutes | `____` minutes | `[ ]` |
| **Ransomware / Malware Compromise** | `____` hours (offline copy) | `____` hours | `[ ]` |

---

## 2. Current-State Storage Inventory (Verified)

| State Type | Location | Included in Backup Bundle? |
| :--- | :--- | :--- |
| **PostgreSQL Data Directory** | `C:\Users\Vedant\pgsql\data` (`futane_erp_uat`) | Yes (`pg_dump -Fc` + `pg_restore --list`) |
| **Uploaded Documents & KYC** | `uploads/` (relative to JVM working dir) | Yes (`zip` bundle) |
| **Logos & Branding Assets** | `uploads/branding/` | Yes (`zip` bundle) |
| **Settings, Templates, Feature Flags** | `t_sys_settings`, `t_cfg_*`, `t_sys_feature_flags` | Yes (inside PostgreSQL dump) |
| **Backups (Primary)** | `backups/` (`*.dump`, `*.zip.enc`) | N/A |
| **Backups (Secondary Media)** | `erp.backup.secondary-dir` (USB / Network Share / Cloud) | Yes (3-2-1 copy) |

---

## 3. Incident Decision Tree

1. **Is the database reachable?**
   - **No:** Check UPS/power & PostgreSQL service (`5432`). If hardware/SSD failed -> activate **Standby** (`docs/runbooks/switch-to-standby.md` or `promote-replica.md`).
   - **Yes, but corrupted / bad import:** Enable **Read-Only Emergency Mode** (`POST /api/admin/emergency-readonly`), then restore (`restore-from-backup.md` or `pitr-scale-restore.md`).
2. **Is the outage > 15 minutes during shift?**
   - Distribute **System Down Cards** & **A4 Paper Forms** (`docs/system-down-cards/`).
   - After recovery, enable `backfill_mode_enabled` and reconcile paper form numbers via `/api/backfill/reconciliation`.

---

## 4. Paper Invoice/Challan Numbering Proposal (For Owner Approval — Existing Logic Unchanged)

- **Option A (Recommended):** Issue pre-printed fallback books with distinct prefix **`MAN/26-27/0001..0100`** (`PaperFormRegistry` enforces uniqueness per `(module_name, paper_form_no)`). Normal ERP numbering (`INV/...`) continues gap-free, and both are cross-referenced via `paper_form_no`.
- **Option B:** Reserve a numeric block (e.g. `90001–90500`) in `DocSequence` for paper books. Requires modifying `DocSequence` allocation—not implemented unless approved.

---

## 5. Weak-Wi-Fi Production Entry Queue-and-Retry Proposal (Design Only)

- When factory floor Wi-Fi drops, queue `POST /api/ppd` payloads in browser `IndexedDB` with a client-generated `Idempotency-Key` (already sent by `jwt.interceptor.ts`), show a `"Pending Sync (N)"` badge, and flush sequentially on `window.online` with server-side idempotency deduplication.

---

## 6. Power, Hardware & Security Checklist (Owner & Ops)

- [ ] **UPS:** Dedicated sine-wave UPS sized for `>= 20 min` runtime covering Server + Router + Switch; configure USB HID graceful shutdown at `20%` battery.
- [ ] **SSD SMART & Disk Space:** Weekly `wmic diskdrive get status` / CrystalDiskInfo check; alert if free disk `< 15 GB`.
- [ ] **Windows Update Policy:** Set Active Hours `06:00 – 22:00` and disable auto-restart during shift hours.
- [ ] **Auto-Start:** Register `postgres.exe`, `start-backend.ps1`, and `lightweight-server.js` via Windows Task Scheduler (`At startup`) + `/actuator/health` check.
- [ ] **Ransomware & Key Recovery:** Keep 1 USB/cloud backup **offline/immutable**; never expose port `5432` outside LAN; store `ERP_BACKUP_KEY` and `APP_ENCRYPTION_KEY` in a sealed physical safe / password manager accessible to Owner + Backup Admin (`2-of-2` custody).
