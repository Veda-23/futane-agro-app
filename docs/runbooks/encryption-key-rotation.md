# Encryption Key Rotation Runbook (Zero-Downtime)

> Applies to AES-256-GCM field encryption handled by `AttributeEncryptor.java`.

## Encrypted Columns (Verified)
- `Employee` ([Employee.java](file:///d:/futane-agro-app/backend/src/main/java/com/futaneagro/entity/Employee.java#L69))
- `Party` ([Party.java](file:///d:/futane-agro-app/backend/src/main/java/com/futaneagro/entity/Party.java#L57))
- `Vendor` ([Vendor.java](file:///d:/futane-agro-app/backend/src/main/java/com/futaneagro/entity/Vendor.java#L54))

`AttributeEncryptor` natively supports:
- `APP_ENCRYPTION_KEY` (`app.encryption.key`) — primary key used for **all new writes** and first decrypt attempt.
- `APP_ENCRYPTION_FALLBACK_KEYS` (`app.encryption.fallback-keys`) — comma-separated old keys tried automatically on read if primary fails.

## Zero-Downtime Rotation Steps
1. **Take a verified backup first:** Run `scripts/backup-database-secure.ps1` and verify its `.sha256` checksum.
2. **Generate a new 32+ byte random key** (`openssl rand -base64 32`) — never paste it into chat or commit to Git.
3. **Update env vars** (`~/uat.env` or `~/prod.env`):
   ```bash
   APP_ENCRYPTION_KEY=<NEW_KEY>
   APP_ENCRYPTION_FALLBACK_KEYS=<OLD_KEY>
   ```
4. **Restart the backend container** (`futane-uat` / `futane-prod`) and verify `GET /actuator/health` returns `{"status":"UP"}`.
   - Old rows still decrypt transparently using `<OLD_KEY>`.
   - New writes and updated rows automatically re-encrypt with `<NEW_KEY>`.
5. **Re-encrypt existing rows** in small batches (touch & re-save `Employee`, `Party`, `Vendor` records during a low-traffic window, or when editing).
6. **Verify no rows depend on `<OLD_KEY>`:** Test reading sample rows in staging/restore-drill with `APP_ENCRYPTION_FALLBACK_KEYS` unset.
7. **Remove `APP_ENCRYPTION_FALLBACK_KEYS`** once verified, and archive `<OLD_KEY>` securely in offline cold storage (`2-of-2` custody) until backup retention expires.

## Security Rules
- Never log plaintext column values or encryption keys.
- Rotate every `12 months` or immediately if an env file / host is suspected compromised.
- Remember: **JWT secret (`JWT_SECRET`)** rotation invalidates active sessions immediately (schedule during a maintenance window).
