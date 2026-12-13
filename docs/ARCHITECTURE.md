# Futane Agro ERP — System Architecture

## 1. High-Level Components & Data Flow

```mermaid
flowchart LR
  UI["Angular 17 SPA (4300 / Nginx)"] -->|HTTPS + JWT| API["Spring Boot 2.7.18 API (8081)"]
  UI -->|WebSocket / STOMP| API
  API --> PG["PostgreSQL 16 (+ Liquibase)"]
  API --> CACHE["Caffeine (lite) / Redis (scale)"]
  API --> OUTBOX["Outbox Worker (outbox_events)"]
  OUTBOX --> TW["Twilio SMS & WhatsApp Cloud API"]
  OUTBOX --> SMTP["SMTP Email"]
  API --> RZP["Razorpay Orders & Webhooks"]
  API --> FB["Firebase Phone MFA"]
  API --> GH["GitHub Issues API (Optional)"]
```

## 2. Deployment Profiles
- **`lite` (`application-lite.properties`)**: Single-node laptop/on-prem profile (`8 GB` RAM ceiling: JVM `-Xms256m -Xmx512m`, HikariCP max `8`, Caffeine in-memory cache, in-memory STOMP simple broker, Node `lightweight-server.js` static cache + `/api` proxy on port `4300`).
- **`scale` (`application-scale.properties` layered on `uat` or `prod`)**: Multi-node clustered profile behind Nginx & PgBouncer (HikariCP max `15`, Redis L2 cache & JWT token blacklist, JDBC `ShedLock`, RabbitMQ AMQP + STOMP broker relay). *(Note: requires `reactor-netty` on classpath + live Redis/RabbitMQ.)*

## 3. Where External Services Are Called
| External Service | Backend Location | Purpose |
| :--- | :--- | :--- |
| **PostgreSQL 16 + Liquibase** | `Spring Data JPA` + `db/changelog/master.xml` | System of record, financial ledgers, audit logs, outbox |
| **Caffeine / Redis** | `CacheConfig`, `TokenBlacklistService` | Dashboard/lookup caching & revoked JWT deny-list |
| **STOMP WebSocket** | `WebSocketConfig`, `NotificationBroadcastService` | Live UI sync & force-logout broadcast |
| **Twilio / WhatsApp Cloud** | `SmsService`, `WhatsAppCloudApiService`, `OutboxService` | OTPs, invoice/payment alerts, S1 ops alerts |
| **Razorpay** | `RazorpayConfig`, `RazorpayService`, `RazorpayWebhookController`, `PaymentLinkService` | Payment links/QR & HMAC-SHA256 webhook reconciliation |
| **Firebase MFA** | `FirebaseMfaService` | Optional phone 2FA verification |
| **GitHub Issues** | `FeedbackReportService` | Optional issue creation from user problem reports |
