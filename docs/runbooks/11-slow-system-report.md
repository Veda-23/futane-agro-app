# Runbook 11: Slow System Report

## Symptoms
- `HighP95Latency` (`>800ms`) alert or user reports sluggish screen/report loading.

## Steps
1. **Read HTTP Timing Headers** (Browser DevTools -> Network):
   - Check `X-Response-Time`, `Server-Timing: app;dur=...`, and `X-Correlation-ID`.
2. **Check Grafana / Prometheus** (`scale` profile):
   - Inspect `http_server_requests_seconds` p95 and `hikaricp_connections_pending`.
3. **Check `pg_stat_statements`** (if enabled):
   ```sql
   SELECT calls, round(mean_exec_time::numeric, 2) AS mean_ms, LEFT(query, 120)
   FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 10;
   ```
4. **Collect Before Escalating**:
   - `X-Correlation-ID`, endpoint URL, timestamp, active profile (`lite` vs `scale`), and `GET /api/admin/governance/extended-health` snapshot.
