# ADR-004: Keyset Pagination for Large Tables

- **Status:** Accepted
- **Context:** `OFFSET` pagination degrades linearly (`O(N)`) on large append-only tables such as `audit_log` and high-volume sales/invoice ledgers.
- **Decision:** Use **keyset (cursor) pagination** (`WHERE (timestamp, id) < (:lastTimestamp, :lastId) ORDER BY timestamp DESC, id DESC`, see `AuditLogRepository.findKeysetPage`) backed by composite B-tree indexes.
- **Consequences:** Constant-time page fetches regardless of table depth and no skipped/duplicate rows when new records arrive mid-scroll.
