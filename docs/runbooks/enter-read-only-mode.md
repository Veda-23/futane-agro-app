# Runbook: Enter / Exit Read-Only Emergency Mode
- **Enable:** `POST /api/admin/emergency-readonly` with `{"enabled": true, "reason": "<reason>"}` (Super Admin).
- **Automatic Activation:** Automatically engages whenever `pg_is_in_recovery()` is `true` or a restore is running via `/api/settings/restore`.
- **Behaviour:** `GET` (viewing, printing invoices/challans, exports) works normally; all `POST/PUT/PATCH/DELETE` return HTTP `503 SYSTEM_READ_ONLY`.
- **Exit:** `POST /api/admin/emergency-readonly` with `{"enabled": false, "reason": "Verified healthy"}`.
