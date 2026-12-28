# Blue-Green Deployment & Safe Chaos Test Plan

## 1. Blue-Green Deployment (EC2-Safe)
- **Current EC2 reality (`909 MiB` RAM):** Do **NOT** run two live Spring Boot JVMs simultaneously (`2 × 277 MiB + OS/Docker/Prometheus` would pressure RAM).
- **On `909 MiB` EC2 (rolling with instant rollback — already active):**
  1. Tag running image as `futane-erp-backend:prev`.
  2. Build new image (`futane-erp-backend:latest`).
  3. Recreate `futane-uat` with `--memory=450m --memory-swap=768m` and poll `http://127.0.0.1:8081/actuator/health`.
  4. On failure → auto-rollback to `:prev`.
- **On `>= 2 GB` RAM VM (true zero-downtime Blue-Green):**
  1. Run **Blue** (`8081`) and **Green** (`8082`) containers side by side.
  2. Poll Green's `/actuator/health` until `{"status":"UP"}`.
  3. Switch Caddy / Nginx upstream from `8081` → `8082` and reload gracefully (`caddy reload` / `nginx -s reload`).
  4. Keep Blue stopped as instant 1-second rollback target for 24h.

## 2. Safe Chaos Test Plan *(UAT/Staging ONLY — Never Live Prod!)*

| Test Case | Safe Action | Expected Behavior (Pass Criteria) |
|---|---|---|
| **1. Container crash recovery** | `docker kill futane-uat` | `--restart unless-stopped` restarts container; `/actuator/health` returns `UP` within `<= 30s` |
| **2. Slow external API timeout** | Point WhatsApp/AI URL to slow mock | `RestTemplate` times out cleanly (`8s`/`15s`) — no hung Tomcat threads |
| **3. Bot / flood burst** | Send 12 rapid `/api/users/login` requests | Returns `429 Too Many Requests` with `Retry-After` header |
| **4. Honeypot bot payload** | POST `/api/users/register` with `website: "http://spam"` | Blocked immediately with `400`, logged `[BOT_BLOCKED]`, no DB row created |
| **5. Backup restore drill** | Run `scripts/restore-drill.ps1` | SHA-256 verified, restores to temp DB, prints row counts, drops temp DB |
