# Runbook: Promote Warm Standby Replica (`scale`)
**Data-Loss Window (RPO):** Asynchronous streaming replication lag (`typically < 1–5 seconds`; `0` if synchronous commit enabled).
1. Confirm primary is unreachable (`pg_isready -h <PRIMARY_IP>`).
2. On replica: `pg_ctl promote -D /var/lib/postgresql/16/main` (or `SELECT pg_promote();`).
3. Update `SPRING_DATASOURCE_URL` on app nodes to `<REPLICA_IP>:5432/futane_erp_prod` and restart app service.
4. Update `nginx` upstream block (`/etc/nginx/conf.d/futane.conf`) and run `nginx -t && systemctl reload nginx`.
5. Verify `/actuator/health` and run `MetricsService` two-way reconciliation.
