# Safe Data Correction Framework

**Golden Rule:** Nobody edits the production database by hand.

## Mandatory Requirements
Every correction script in `scripts/corrections/YYYYMMDD-ISSUE-description.sql` must:
1. Declare `-- @TABLE:`, `-- @ID_COLUMN:`, `-- @WHERE:`, and `-- @SET:` metadata.
2. Be run first with `--dry-run` (default) to print exact `BEFORE` and `AFTER` JSON rows.
3. Require `--issue`, `--approver`, and `--expected-count`. The runner **aborts** if the actual row count differs from `--expected-count`.
4. Copy every affected row into `correction_backup` and record `DATA_CORRECTION` in `audit_log` inside a single `BEGIN ... COMMIT` transaction.
5. Financial records: prefer reversal + new entry over editing history; closed periods are read-only unless reopened by a Super Admin with a reason.
