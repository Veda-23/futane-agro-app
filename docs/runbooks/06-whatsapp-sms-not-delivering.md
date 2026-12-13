# Runbook 06: WhatsApp or SMS Not Delivering

## Symptoms
- `OUTBOX_DLQ` or `OUTBOX_STALE` alert; customers not receiving notifications.

## Steps
1. Inspect pending and dead-letter outbox messages:
   ```sql
   SELECT status, COUNT(*), MIN(created_at) FROM outbox_events GROUP BY status;
   SELECT id, event_type, error_message, retry_count FROM outbox_events WHERE status IN ('FAILED','DEAD_LETTER') ORDER BY created_at DESC LIMIT 20;
   ```
2. Check provider credentials (`TWILIO_ACCOUNT_SID`, `WHATSAPP_CLOUD_TOKEN`) and Meta/Twilio template approval status.
3. Once provider issue is resolved, requeue failed events safely:
   ```sql
   UPDATE outbox_events SET status = 'PENDING', retry_count = 0 WHERE status = 'FAILED';
   ```
