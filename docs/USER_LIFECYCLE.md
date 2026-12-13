# Futane Agro ERP — User Administration & Lifecycle Policy

## 1. Core Rules
1. **New User Approval**: Self-registered accounts start as `PENDING_APPROVAL` and cannot log in until a `SUPER_ADMIN` approves them (`POST /api/admin/users/{username}/approve`).
2. **No Shared Accounts**: Every employee/operator must have an individual username; shared logins are prohibited so `audit_log` attribution remains legally defensible.
3. **Role Changes Logged**: Every role update is recorded in logs/audit trail (`USER_ROLE_CHANGED`, `USER_APPROVED`, `USER_DISABLED`).
4. **90-Day Inactivity Flag**: Accounts with `last_login_at` older than 90 days (or never logged in) are flagged `inactive90Days: true` in user lists and monthly access exports.

## 2. Same-Day Leaver Disablement Checklist
When an employee leaves or changes role:
- [ ] Immediately call `POST /api/admin/users/{username}/disable` (sets `status = DISABLED`, `accountLocked = true`).
- [ ] Trigger `POST /api/admin/sessions/force-logout-all` if immediate token invalidation is required.
- [ ] Revoke any external API keys or WhatsApp/Twilio/Razorpay dashboard access.
- [ ] Log confirmation in the monthly access review.

## 3. Monthly "Who Has Access to What" Export
Run on the 1st of every month for Owner review:
```powershell
# Authenticated as SUPER_ADMIN
GET /api/admin/users/access-export
```
Review all `ACTIVE` users, verify roles match current duties, and disable any `inactive90Days: true` accounts no longer needed.
