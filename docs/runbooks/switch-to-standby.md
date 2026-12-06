# Runbook: Switch to Second-Machine Standby (`lite`)
1. On standby PC (PostgreSQL 16, Java 17, Node 18+ pre-installed), copy latest `.dump` / `.zip.enc` from USB or network share.
2. Run `scripts\standby-sync-and-restore.ps1 -BackupFile <path>.dump`.
3. Start backend (`scripts\start-backend.ps1`) and frontend (`node scripts\lightweight-server.js 4300`).
4. Update shopfloor/office browser shortcut to `http://<STANDBY_LAN_IP>:4300`.
