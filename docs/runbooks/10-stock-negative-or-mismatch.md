# Runbook 10: Stock Shows Negative or Does Not Match

## Symptoms
- `NEGATIVE_STOCK` alert or warehouse physical count differs from ERP stock.

## Steps
1. **Run Reconciliation Query**:
   ```sql
   SELECT crate_type, material_type, current_stock, total_produced, sold_stock
   FROM t_inv_inventory
   WHERE current_stock < 0 OR (total_produced - sold_stock) <> current_stock;
   ```
2. **Correct Safely**:
   - Prefer an **Inventory Adjustment** entry in the ERP UI so the change is audited.
   - If a scripted fix is required, author a script in `scripts/corrections/YYYYMMDD-ISSUE-stock-fix.sql`, test with `--dry-run`, obtain Owner approval, and execute with `run-correction.mjs`.
