# Futane Agro ERP — Production Go-Live Checklist, Rollback & Env Reference

## 1. Pre-Flight Go-Live Checklist
- [ ] **Rotate all previously committed credentials** (DB password, JWT secret, AES encryption key, Razorpay keys/webhook secret, Gmail app password, Twilio SID/token).
- [ ] **Create `.env` from `.env.example`** on the production host with `chmod 600 .env`. Verify zero placeholder values remain.
- [ ] **TLS / HTTPS Certificates**: Provision Let's Encrypt certificates for your production domain (`certbot certonly --webroot ...`) and verify `/etc/letsencrypt/live/<domain>/fullchain.pem` and `privkey.pem` match `gateway/nginx.conf`.
- [ ] **Firewall & Network**: Open only ports `80` (HTTP redirect), `443` (HTTPS), and `22` (SSH). Confirm port `5432` (PostgreSQL), `8080` (API), and `8082` (Actuator) are **not** publicly reachable.
- [ ] **Clean-Install Mode**: Confirm `SPRING_PROFILES_ACTIVE=prod,lite` (or `prod,scale` with Redis). **Never** include `demo` in production.
- [ ] **First Admin Login**: Start stack (`docker compose -f docker-compose.prod.yml up -d`), capture the one-time generated `SUPER_ADMIN` password from `docker logs futane_agro_backend_prod`, log in, and **immediately change the password**.
- [ ] **Verify Health**: `docker exec futane_agro_backend_prod wget -qO- http://127.0.0.1:8082/actuator/health` returns `{"status":"UP"}`.
- [ ] **Schedule Nightly Backup**: Enable cron/Task Scheduler for `scripts/backup-postgres-nightly.sh` (or Spring Boot `ScheduledBackupService` at 23:30 daily) and verify one test restore.

---

## 2. Rollback Steps
If a production release exhibits critical issues after deployment:
1. **Stop the new application containers** (do NOT drop `postgres_prod_data`):
   ```bash
   docker compose -f docker-compose.prod.yml stop backend-prod frontend-prod gateway
   ```
2. **Restore database snapshot** (only if schema/data migrations were applied and incompatible):
   ```bash
   ./scripts/restore-postgres.sh ./backups/<pre_release_backup>.sql futane_erp_prod
   ```
3. **Check out the previous known-good Git tag/commit**:
   ```bash
   git checkout <previous-release-tag>
   docker compose -f docker-compose.prod.yml up -d --build
   ```
4. **Verify**: Check `https://<your-domain>/api/health` and confirm login + dashboard KPIs load cleanly.

---

## 3. Environment Variable Reference
| Variable | Required | Description |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | Yes | `prod,lite` (single-node) or `prod,scale` (clustered + Redis). Never `demo`. |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Yes | PostgreSQL 16 host, port (`5432`), and database name (`futane_erp_prod`). |
| `DB_USERNAME`, `DB_PASSWORD` | Yes | Least-privilege PostgreSQL app user and strong password. |
| `JWT_SECRET` | Yes | Base64/random secret (>= 64 chars) for HS256 JWT signing. |
| `JWT_EXPIRATION_MS` | No | Access token TTL in ms (default `900000` = 15 min). |
| `JWT_REFRESH_EXPIRATION_MS` | No | Refresh token TTL in ms (default `604800000` = 7 days). |
| `APP_ENCRYPTION_KEY` | Yes | 32-char key for AES-256-GCM field encryption (`APP_ENCRYPTION_KEY`). |
| `CORS_ALLOWED_ORIGINS` | Yes | Comma-separated HTTPS origins (e.g., `https://erp.yourdomain.com`). |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_PASSWORD` | Bootstrap | Optional initial `SUPER_ADMIN` credentials on empty DB (auto-generated if blank). |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Payments | Live Razorpay API keys and webhook HMAC secret. |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` | Email | SMTP relay host, port (`587`), username, and app password. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` | SMS | Twilio credentials and sender number. |
| `AUTH_MFA_FIREBASE_ENABLED`, `FIREBASE_CREDENTIALS_PATH` | MFA | Enable Firebase Phone MFA (`true`/`false`) and path to service-account JSON. |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Scale | Required when `scale` profile is active for JWT deny-list & cache. |
| `ERP_BACKUP_DIR`, `ERP_BACKUP_RETENTION_DAYS` | Backups | Backup storage directory and retention window (default `30` days). |
