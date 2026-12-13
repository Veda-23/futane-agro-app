# Runbook 07: Razorpay Payment Received But Not Shown

## Symptoms
- Customer paid via Razorpay link/QR, but sale/invoice balance did not update, or `RazorpayWebhookSignatureFailure` alert fired.

## Steps
1. Check `audit_log` and application logs for `RAZORPAY` webhook signature failures or correlation IDs:
   ```sql
   SELECT timestamp, username, action, new_value FROM audit_log WHERE action ILIKE '%RAZORPAY%' OR new_value ILIKE '%razorpay%' ORDER BY timestamp DESC LIMIT 20;
   ```
2. Verify `RAZORPAY_WEBHOOK_SECRET` in `.env` / secret manager matches the Razorpay Dashboard webhook secret.
3. Replay safely using the Razorpay `event_id` / `Idempotency-Key` (never record a duplicate payment):
   - In Razorpay Dashboard -> Webhooks -> Redeliver event, OR call the payment verification endpoint with the Razorpay `payment_id` and `order_id`.
