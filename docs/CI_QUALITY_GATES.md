# CI Quality Gates & How to Read a Failed Check

All merge-blocking gates live in [`.github/workflows/quality-gates.yml`](file:///c:/Users/Vedant/.gemini/antigravity-ide/scratch/futane-agro-app/.github/workflows/quality-gates.yml) and [`ci/quality-budgets.json`](file:///c:/Users/Vedant/.gemini/antigravity-ide/scratch/futane-agro-app/ci/quality-budgets.json) (plus `migration-check` in [`deploy.yml`](file:///c:/Users/Vedant/.gemini/antigravity-ide/scratch/futane-agro-app/.github/workflows/deploy.yml)).

---

## Bundle Budget Report
- **Observed Current Initial Bundle (`build:uat`)**: **2.53 MB** raw (**433.14 kB** estimated transfer)
- **Proposed Merge-Blocking Limit**: **2.85 MB** raw (`2,988,441` bytes) / **500 kB** transfer (~12% headroom)

---

## How to Read a Failed Check

| Failed Job / Step | What It Means | How to Fix |
| :--- | :--- | :--- |
| `secret-scan` (Gitleaks) | A token, key, or credential pattern was committed. | Remove secret from code, rotate the credential, and rewrite commit if pushed. |
| `FinancialRegressionSuiteTest` | Invoice GST split, total, or remaining balance math drifted. | **Stop immediately** — do not merge; compare against hand-checkable values (`10 * 100 + 18% = 1180`). |
| `migration-check` | Liquibase failed on empty/restored DB or added a table-locking index. | Use `CREATE INDEX CONCURRENTLY IF NOT EXISTS` with `runInTransaction:false` and add `--rollback`. |
| `Design System Lint & Type Check` | Hardcoded hex/style violation or TypeScript error. | Fix inline colors to CSS tokens (`_tokens.scss`) and run `npx tsc --noEmit`. |
| `npm audit` / `OWASP` | High/Critical vulnerability (`CVSS >= 7.0`). | Upgrade the vulnerable dependency or document a verified suppression if not reachable. |
| `check-translations.mjs` | A newly added `en` key is missing in `mr` or `hi`. | Add the Marathi and Hindi translations in `frontend/src/app/translate.service.ts`. |
| `check-bundle-budget.mjs` | Initial JS/CSS exceeded `2.85 MB`. | Move heavy libraries (`xlsx`, `jspdf`, `html2canvas`) to dynamic `import()` lazy chunks. |
| `smoke-5-flows.mjs` | One of the 5 core flows (Production, Sale, Payment, Invoice PDF, Dispatch) broke. | Check the `[FLOW-N]` error line and inspect backend logs for `X-Correlation-ID`. |
| `axe-a11y-check.mjs` | Critical accessibility violation on one of the 10 core screens. | Add missing `alt` attributes, `aria-label`s, or contrast fixes. |
| `k6-perf-budget.js` | Endpoint `p95 > 800ms`, `> 20%` slower than baseline, or error rate `> 1%`. | Check `RequestTimingFilter` slow logs and `pg_stat_statements` (Runbook 11). |
