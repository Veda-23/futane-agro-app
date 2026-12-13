# Runbook: Safe Re-Entry After Downtime (Backfill Mode)
1. Enable `backfill_mode_enabled` in **Settings -> Feature Flags**.
2. Enter paper forms with original `transactionDate` (separate from `entryDate`) and mandatory `paperFormNo` via `/api/backfill/register-paper-form` (enforces `(module_name, paper_form_no)` uniqueness).
3. Run post-outage reconciliation: `GET /api/backfill/reconciliation?moduleName=<MOD>&prefix=<PRE>&startNo=<N>&endNo=<M>` to list any missing paper forms.
4. Disable `backfill_mode_enabled` once reconciliation shows 0 missing forms.
