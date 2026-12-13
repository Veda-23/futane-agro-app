# Runbook: Power Failure & Unclean Shutdown Recovery
1. During power cut: UPS keeps Server + Router running; if battery hits 20%, trigger graceful shutdown (`Stop-Computer`).
2. When power stabilizes: Boot server, verify PostgreSQL (`5432`), backend (`8081`), and frontend (`4300`) auto-start.
3. Check `/actuator/health` and PostgreSQL recovery logs (`C:\Users\Vedant\pgsql\data\log`).
4. Run `MetricsService` two-way reconciliation before resuming normal entry.
