# Futane Agro ERP — SLO, Error Budget & RTO/RPO Targets

> Aligned with live Prometheus rules in [prometheus-alerts.yml](file:///d:/futane-agro-app/monitoring/prometheus-alerts.yml) and [BCP_DR_PLAN.md](file:///d:/futane-agro-app/docs/BCP_DR_PLAN.md).

## 1. Service Level Objectives (SLOs)

| Indicator (SLI) | Target (SLO) | Monthly Error Budget | Matching Alert Rule |
|---|---|---|---|
| **Availability** (`/actuator/health`) | **99.5%** *(30d rolling)* | **~3.6 hours** downtime/mo | `ServiceDown` (`up == 0` for `2m`) |
| **API Latency (p95)** | **< 800 ms** | 5% of requests may exceed | `HighP95Latency` *(enabled in Wave 1!)* |
| **HTTP 5xx Error Rate** | **< 1.0%** | 1% server errors max | `High5xxErrorRate` (`> 1%` for `5m`) |
| **Backup Freshness** | **<= 24 h** | Max 2h grace (`26h`) | `BackupStaleOrShrunk` |

### Error Budget Policy
- **> 50% budget remaining:** Ship features normally.
- **20–50% remaining:** Prioritize reliability fixes before new features.
- **< 20% remaining / exhausted:** **Freeze non-critical releases**; focus strictly on stability, root-cause fixes, and rollback hardening.

## 2. Proposed RTO & RPO Targets *(Owner Sign-Off Required)*

| Scenario | Proposed RPO (Max Data Loss) | Proposed RTO (Max Downtime) | Recovery Method |
|---|---|---|---|
| **Power / Container Crash (`lite` / EC2)** | `0 min` (committed tx) | **`<= 5 min`** | `--restart unless-stopped` + `futane-erp-backend:prev` |
| **Corrupted DB / Bad Import (`lite`)** | **`<= 24 h`** (daily dump) | **`<= 30 min`** | `scripts/restore-drill.ps1` → restore latest `.dump` |
| **Host / Disk Failure (`lite` Standby)** | **`<= 24 h`** (offsite copy) | **`<= 2 h`** | Restore from `ERP_BACKUP_SECONDARY_DIR` |
| **Scale Profile (`scale` PITR)** | **`<= 5 min`** (WAL archive) | **`<= 15 min`** | Streaming replica promotion / PITR |
