# Runbook 02: Cannot Log In / Account Locked / Forgot Password

## Symptoms
- `403 Account is locked due to 5 failed attempts. Locked for 30 minutes.`
- `403 Account is pending Super Admin approval.` or `Account has been disabled.`

## Steps
1. **Standard User Reset (Super Admin logged in)**:
   - Open **Settings > User Access** (or `PUT /api/users/{username}` with `accountLocked: false`, `password: <temp>`).
   - For pending accounts: `POST /api/admin/users/{username}/approve`.
2. **If Super Admin is Locked Out (Emergency DB Unlock)**:
   - Connect via `psql` and clear lockout on `SUPER_ADMIN` only:
     ```sql
     UPDATE t_core_user SET account_locked = false, failed_attempts = 0, lock_time = NULL WHERE username = 'SUPER_ADMIN';
     ```
   - Expected output: `UPDATE 1`.
   - If password is lost, generate a temporary BCrypt hash via Spring/Node and update `password`, setting `force_password_change = true`.
