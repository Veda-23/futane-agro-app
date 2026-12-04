# Futane Agro ERP — Privacy-Friendly Adoption Analytics

> **Goal:** Learn where users struggle and which features are unused, **without tracking individuals**.

---

## 1. Exactly What Is Collected
Every event in `adoption_event` (`POST /api/adoption/events`) records **only**:
- `event_type`: `screen_opened`, `form_submitted`, `form_validation_failed`, `error_shown`, `report_generated`, `export_clicked`
- `user_role`: Role name (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `ACCOUNTANT`, `OPERATOR`, `VIEWER`)
- `screen_name`: Tab/screen identifier (e.g. `sales`, `production`, `invoices`)
- `field_name`: Optional form field identifier on validation failure (e.g. `quantity`)
- `duration_ms`: Screen/operation duration in milliseconds
- `success`: `true` or `false`
- `app_version`: Bundle version
- `event_date` / `created_at`: Timestamp

## 2. What Is NEVER Collected
- **NO** usernames, employee names, or user IDs
- **NO** form field values, customer names, phone numbers, Aadhaar numbers, or rupee amounts
- **NO** IP addresses or keystroke/mouse-movement tracking

## 3. Owner Controls & Privacy Notice
- A `SUPER_ADMIN` can switch analytics **off completely** at any time from **Adoption Analytics -> Switch Analytics Off** (`POST /api/admin/adoption/toggle`).
- Add a one-line disclosure in the published employee privacy notice ([`PRIVACY_NOTICE_DRAFT.md`](file:///c:/Users/Vedant/.gemini/antigravity-ide/scratch/futane-agro-app/docs/PRIVACY_NOTICE_DRAFT.md)) stating that role-level screen usage and timing counts (with no names or input values) are recorded to improve usability.
