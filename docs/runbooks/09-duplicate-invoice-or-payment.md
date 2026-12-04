# Runbook 09: Duplicate Invoice or Payment Reported

## Symptoms
- `DUPLICATE_INVOICE_NO` alert or user reports two invoices/payments for the same transaction.

## Steps
1. **Confirm via read-only SQL**:
   ```sql
   SELECT invoice_no, COUNT(*) FROM t_fin_invoice WHERE is_active = true GROUP BY invoice_no HAVING COUNT(*) > 1;
   SELECT id, party_id, amount, payment_date FROM t_pay_payment_collection ORDER BY created_at DESC LIMIT 20;
   ```
2. **Reverse (Never Delete Financial History)**:
   - Use the application reversal/adjustment workflow (or credit note once enabled) to offset the duplicate entry, keeping the original record for GST audit compliance.
3. **Find Root Cause**:
   - Check `Idempotency-Key` headers in logs (`RequestTimingFilter`) and ensure the UI submit button was disabled during in-flight requests.
