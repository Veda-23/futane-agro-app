# ADR-001: PostgreSQL 16 as Primary Database

- **Status:** Accepted
- **Context:** Futane Agro ERP manages financial ledgers, GST tax invoices, inventory stock balances, and audit trails requiring strict ACID transactions.
- **Decision:** Use **PostgreSQL 16** with **Liquibase** versioned SQL migrations (`backend/src/main/resources/db/changelog/`).
- **Consequences:** Strong transactional guarantees (`SERIALIZABLE`/`READ COMMITTED` + row locking), `pg_trgm` full-text search indexes, native date/range partitioning for `audit_log`, and reliable `pg_dump`/`psql` backup & point-in-time restore tooling.
