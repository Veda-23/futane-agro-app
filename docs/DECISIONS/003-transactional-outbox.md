# ADR-003: Transactional Outbox Pattern

- **Status:** Accepted
- **Context:** Sending WhatsApp/SMS/Email notifications directly inside a sales/payment HTTP request risks either failing a financial transaction when Twilio/Meta is slow, or sending a phantom alert if the DB transaction rolls back.
- **Decision:** Persist outbound messages to `outbox_events` in the same DB transaction (`OutboxService`) and dispatch asynchronously via a background worker with retry & dead-letter tracking.
- **Consequences:** Financial commits stay fast and atomic; failed external deliveries are visible in `outbox_events` and monitored in Part 4.
