# Runbook: Continuous WAL Archiving & Point-in-Time Recovery (`scale` — e.g., "10:42 yesterday")
1. Configure `postgresql.conf`: `wal_level = replica`, `archive_mode = on`, `archive_command = 'pgbackrest --stanza=futane archive-push %p'` (or `wal-g wal-push %p`).
2. Schedule daily base backup: `0 1 * * * pgbackrest --stanza=futane --type=diff backup`.
3. **To restore to "10:42 yesterday" (IST):**
   - Stop app & PostgreSQL on target host.
   - Run: `pgbackrest --stanza=futane --type=time "--target=2026-12-04 10:42:00+05:30" --target-action=promote restore`
   - Start PostgreSQL, verify `SELECT now();` and latest transaction timestamp, then enable Read-Only Mode briefly to verify before opening writes.
