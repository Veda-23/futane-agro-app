# Futane Agro ERP — Release Engineering Process

> **Goal:** Any fix can reach users in under an hour with a tested, documented way back.

---

## 1. Branching & Versioning
- **`main`**: Always deployable. Protected branch; merges require green CI + smoke test.
- **Feature branches**: `feat/<short-name>` or `fix/<short-name>` (short-lived, merged via PR).
- **Urgent production fixes**: `hotfix/<issue-id>-<short-name>` branched from the latest release tag on `main`, merged back into `main`.
- **Single Source of Truth Version**: Stored in [`VERSION`](file:///c:/Users/Vedant/.gemini/antigravity-ide/scratch/futane-agro-app/VERSION) and synced to `backend/pom.xml`, `frontend/package.json`, and `frontend/src/environments/version.ts` via:
  ```bash
  node scripts/sync-version.mjs [X.Y.Z]
  ```
- **Runtime Visibility**: Exposed at `/actuator/info` (`build.version`, `build.time`, `git.commit.id.abbrev`) and displayed in the Sidebar footer and **Settings > Governance**.
- **Stale UI Protection**: The frontend polls `/actuator/info` every 3 minutes (when authenticated) and displays *"New version available, click to reload"* whenever the server version/commit differs from the loaded bundle.

---

## 2. Safe Database Migrations (Expand / Contract)
1. **Never rename or drop a column in the same release that stops using it**:
   - **Release N (Expand)**: Add the new column/table; application writes both old and new.
   - **Release N+1 (Migrate Reads)**: Backfill old rows; application reads from the new column.
   - **Release N+2 (Contract)**: Drop the old column.
2. **Rollback Blocks**: Every Liquibase changeset in `backend/src/main/resources/db/changelog/` must include a `--rollback ...` SQL block, or be explicitly commented `--rollback not-applicable (forward-only: <reason>)`.
3. **Lock Safety**: On large tables (`audit_log`, `t_sal_sales`, `t_pay_payment_collection`, `t_fin_invoice`), always use `CREATE INDEX CONCURRENTLY IF NOT EXISTS ...` inside a non-transactional changeset (`runInTransaction:false`) so writes are not blocked.
4. **CI Gate**: `.github/workflows/deploy.yml` (`migration-check` job) validates migrations on both an empty PostgreSQL 16 DB and a restored snapshot, flagging non-concurrent index DDL.

---

## 3. Release Execution & Deploy Order
Run [`scripts/release.ps1`](file:///c:/Users/Vedant/.gemini/antigravity-ide/scratch/futane-agro-app/scripts/release.ps1) (Windows) or [`scripts/release.sh`](file:///c:/Users/Vedant/.gemini/antigravity-ide/scratch/futane-agro-app/scripts/release.sh) (Linux):
1. **Enable Maintenance Banner** (optional for schema/breaking deploys): Super Admin enables *"Update in progress, please save your work"* in **Settings > Governance** (`POST /api/system/maintenance`), blocking mutating API calls (`503`).
2. **Pre-Deploy Backup**: `pg_dump` runs automatically; release **aborts** if backup fails.
3. **Database Migration**: Liquibase applies pending changesets on startup/migration step.
4. **Deploy Backend**:
   - `lite` profile: restart single JAR (`java -Xms256m -Xmx512m -jar releases/vX.Y.Z/futane-agro-app-X.Y.Z.jar --spring.profiles.active=lite`).
   - `scale` profile: rolling restart one backend node at a time behind Nginx.
5. **Smoke Test #1**: Run `node scripts/smoke-test.mjs` (verifies `/actuator/health`, `/actuator/info`, login, Dashboard, test party create+delete, test sale+invoice create+PDF, cleanup). **Fail release if any step fails.**
6. **Deploy Frontend**: Extract `frontend-dist-X.Y.Z.zip` / `.tar.gz` (hashed JS/CSS filenames) to static root / Nginx.
7. **Smoke Test #2**: Re-run `node scripts/smoke-test.mjs` against live frontend URL.
8. **Disable Maintenance Banner**: Toggle off in **Settings > Governance**.

---

## 4. Feature Flags Classification

| Flag / Setting Key | Classification | Removal / Lifecycle Policy |
| :--- | :--- | :--- |
| `gst.einvoice.enabled` | **Release Toggle (Temporary)** | Enable for pilot -> general availability; convert to permanent statutory toggle or remove legacy bypass within 2 releases after GA. |
| `feature.locked_periods.enabled` | **Release Toggle (Temporary)** | Pilot rollout for accounting period lock; promote to core invariant within 2 releases. |
| `feature.whatsapp_alerts`, `feature.storefront`, `feature.gps_tracking`, `feature.razorpay_links`, `feature.analytics_bi` | **Permanent Module Switch** | Tenant-level business capability switches managed via Settings > Feature Flags. |

---

## 5. Rollback Procedures & Maximum Data Loss (RPO)

| Release Type | Rollback Steps | Max Acceptable Data Loss (RPO) |
| :--- | :--- | :--- |
| **Frontend-Only** | Redeploy previous `releases/v<PREV>/frontend-dist-<PREV>.zip` to static directory (`lightweight-server.js` / Nginx reload). | **0** (stateless UI assets). |
| **Backend-Only** | Stop current JAR, start `releases/v<PREV>/futane-agro-app-<PREV>.jar` with `--spring.profiles.active=lite` (or rolling swap under `scale`), re-run `node scripts/smoke-test.mjs`. | **0** (expand/contract ensures DB schema remains backward-compatible with `v<PREV>`). |
| **Database Migration** | 1) Run Liquibase rollback (`mvn liquibase:rollback -Dliquibase.rollbackCount=1`), OR 2) Restore pre-deploy `backups/pre-release-v<VER>-<TS>.sql` (`psql -f ...`). | **0** for additive/expand rollbacks; **up to maintenance window duration (<= 5 min)** if full `pg_dump` restore is required after writes resumed. |

---

## 6. Recorded Dry Run & Rollback Practice (`v6.1.0`)
- **Dry Run Command**: `powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -DryRun -SkipTests`
- **Artifacts Staged (`releases/v6.1.0/`)**:
  - `futane-agro-app-6.1.0.jar` (`137,820,841` bytes)
  - `frontend-dist-6.1.0.zip` (`2,222,154` bytes)
  - `SHA256SUMS.txt` (`982` bytes)
  - `CHANGELOG.md` generated for `v6.1.0`
- **Practiced Rollback Timing (`lite` profile)**: Extracted `frontend-dist-6.1.0.zip`, launched `futane-agro-app-6.1.0.jar --spring.profiles.active=lite --server.port=8081`, and polled `/actuator/health` until `UP` — completed in **85.71 seconds** (~1.4 minutes).
