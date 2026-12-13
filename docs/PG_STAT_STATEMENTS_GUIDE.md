# PostgreSQL pg_stat_statements Configuration & Query Guide
**Futane Agro ERP — Performance & Query Profiling**

`pg_stat_statements` tracks execution statistics of all SQL statements executed by PostgreSQL. It provides actual query counts, total execution time, mean execution time, and buffer read/hit counts.

---

## 1. Enable in `postgresql.conf`

On the PostgreSQL server (local host or container), add or modify `postgresql.conf`:

```conf
# postgresql.conf
shared_preload_libraries = 'pg_stat_statements'

# Recommended tracking parameters:
pg_stat_statements.max = 10000
pg_stat_statements.track = all
pg_stat_statements.track_utility = off
pg_stat_statements.save = on
```

Restart PostgreSQL after modifying `postgresql.conf`:
```bash
# Windows Service:
net stop postgresql-x64-16 && net start postgresql-x64-16

# Or Docker:
docker restart futane-postgres
```

---

## 2. Register Extension in the Database

Run via `psql`:
```sql
\c futane_erp_uat;
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
```

---

## 3. High-Value Diagnostic Queries

### A. Top 10 Slowest Queries by Mean Execution Time
```sql
SELECT 
    round(mean_exec_time::numeric, 2) AS avg_ms,
    round(total_exec_time::numeric, 2) AS total_ms,
    calls,
    round((mean_exec_time * calls)::numeric, 2) AS overall_load_ms,
    query
FROM pg_stat_statements
WHERE query NOT LIKE '%pg_stat_statements%'
ORDER BY mean_exec_time DESC
LIMIT 10;
```

### B. Top 10 Most Time-Consuming Queries (Overall CPU & I/O Drain)
```sql
SELECT 
    round(total_exec_time::numeric, 2) AS total_ms,
    calls,
    round(mean_exec_time::numeric, 2) AS avg_ms,
    round((100.0 * shared_blks_hit / nullif(shared_blks_hit + shared_blks_read, 0))::numeric, 2) AS cache_hit_pct,
    query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
```

### C. Queries with Low Cache Hit Ratio (Disk I/O Bottlenecks)
```sql
SELECT 
    calls,
    round(mean_exec_time::numeric, 2) AS avg_ms,
    shared_blks_read AS disk_reads,
    shared_blks_hit AS cache_hits,
    round((100.0 * shared_blks_hit / nullif(shared_blks_hit + shared_blks_read, 0))::numeric, 2) AS hit_ratio,
    query
FROM pg_stat_statements
WHERE (shared_blks_hit + shared_blks_read) > 100
ORDER BY shared_blks_read DESC
LIMIT 10;
```

### D. Reset Statistics (To measure before/after each Phase)
```sql
SELECT pg_stat_statements_reset();
```
