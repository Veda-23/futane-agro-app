# Runbook 03: Database Full or Slow

## Symptoms
- Slow queries (`>500ms`), `HikariPool` timeout, or disk usage `>80%`.

## Steps
1. Check active & waiting PostgreSQL connections:
   ```sql
   SELECT state, COUNT(*) FROM pg_stat_activity WHERE datname = current_database() GROUP BY state;
   ```
   Expected output: `active` <= 8 (`lite`) or <= 15 (`scale`).
2. Check long-running queries (`>10s`):
   ```sql
   SELECT pid, now() - query_start AS duration, state, LEFT(query, 120) FROM pg_stat_activity WHERE state <> 'idle' AND now() - query_start > interval '10 seconds';
   ```
3. Reclaim dead tuples and refresh planner statistics:
   ```sql
   VACUUM ANALYZE;
   ```
4. Check disk space:
   ```powershell
   Get-PSDrive C | Select-Object Used,Free
   ```
   Prune old logs/temp files if free space `<15%`.
