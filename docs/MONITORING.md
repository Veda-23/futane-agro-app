# Futane Agro ERP — Monitoring, Alerting & Daily Digest

> **Goal:** The team hears about a problem before the users do.

---

## 1. Architecture by Profile
- **`scale` Profile**: Prometheus scrapes `/actuator/prometheus` and evaluates [`monitoring/prometheus-alerts.yml`](file:///c:/Users/Vedant/.gemini/antigravity-ide/scratch/futane-agro-app/monitoring/prometheus-alerts.yml). Grafana dashboards visualize JVM heap, HikariCP pool, p95 latency, and business gauges.
- **`lite` Profile**: `OperationalMonitoringService` runs in-process scheduled checks every 5 minutes (plus [`scripts/lite-health-check.ps1`](file:///c:/Users/Vedant/.gemini/antigravity-ide/scratch/futane-agro-app/scripts/lite-health-check.ps1) externally verifying `/actuator/health` 2x in a row).

---

## 2. Alert Matrix (Who Is Alerted for What)

| Alert | Category | Severity | Channel | Recipient |
| :--- | :--- | :--- | :--- | :--- |
| Service down (2 consecutive health failures) | Technical | **S1** | Email + WhatsApp | Tech On-Call + Owner |
| p95 latency > 800 ms (5m) or 5xx rate > 1% (5m) | Technical | **S1/S2** | Email (+ WhatsApp if S1) | Tech On-Call |
| Hikari pending > 0 (1m), Disk > 80%, Heap > 85% | Technical | **S2** | Email | Tech On-Call |
| Backup > 26h old or size drop > 30% | Technical | **S1** | Email + WhatsApp | Tech On-Call + Owner |
| TLS cert expires < 14 days | Technical | **S2** | Email | Tech On-Call |
| Outbox DLQ > 0 or pending > 10m | Technical | **S2** | Email | Tech On-Call |
| Failed login spike / repeated 403s | Security | **S1/S2** | Email (+ WhatsApp if S1) | Super Admin + Tech On-Call |
| No invoice/sale/production for 3h (08:00–20:00) | Business | **S2** | Email | Manager + Tech On-Call |
| Invoice number gap/duplicate, over-allocated payment | Business | **S1** | Email + WhatsApp | Owner + CA + Tech On-Call |
| Negative stock for any item | Business | **S2** | Email | Manager + Operator Lead |
| Nightly sales/collections/bank mismatch | Business | **S1** | Email + WhatsApp | Owner + CA + Tech On-Call |
| Razorpay webhook signature failure | Business | **S1** | Email + WhatsApp | Tech On-Call + Accountant |
| **Daily 08:00 AM Health Digest** | Digest | Info | Email | Owner + Super Admin |

> **Privacy Rule:** Alert bodies and the 08:00 AM digest contain **counts and statuses only** — never customer names, phone numbers, Aadhaar, or rupee amounts.

---

## 3. External Uptime Check (Beyond LAN)
When deployed on a public domain, configure a free external monitor (e.g., UptimeRobot, Better Stack, or Healthchecks.io) to poll `https://<domain>/actuator/health` every 5 minutes and alert after 2 consecutive failures.

---

## 4. Super Admin Extended Health Screen
**Settings > Governance** displays:
- Version, commit, uptime, JVM heap, disk usage
- Last backup time & size, last restore test timestamp
- Outbox queue depth & dead-letter count
- Scheduled job last-run times (from `shedlock`)
- Nightly reconciliation status & active alerts
- Explicit **"What this measures"** indicator captions on every metric.
