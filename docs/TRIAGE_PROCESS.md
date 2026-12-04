# Futane Agro ERP — Bug Reporting & Triage Process

> **Goal:** A user can report a problem in 30 seconds and the developer receives everything needed to reproduce it.

---

## 1. Severity Levels & Response Targets

| Severity | Meaning | Example | First Response | Fix Target |
| :--- | :--- | :--- | :--- | :--- |
| **S1** | Money or legal impact, or system down | Wrong invoice total, duplicate invoice numbers, cannot log in, data loss | **1 hour** | **Same day, hotfix** |
| **S2** | A core task is blocked, with no workaround | Cannot save production log, PDF fails | **4 hours** | **2 working days** |
| **S3** | A workaround exists, or cosmetic in a key screen | Wrong label, slow report, button clipped | **2 working days** | **Next release** |
| **S4** | Suggestion or minor polish | New column, new filter | **Weekly review** | **Roadmap** |

---

## 2. How Users Report a Problem
- Click the **Bug / Report a Problem** button in the top header (visible to **all roles**).
- Fill in: *What were you doing?*, *What happened?*, *What did you expect?*, and *Severity*.
- The app automatically attaches (with tokens, passwords, Aadhaar, card, and bank numbers stripped):
  - Screen name, route, app version & commit, user ID & role, browser & viewport size, language, timestamp + timezone
  - Last 20 API calls (`method`, sanitized `url`, `status`, `durationMs`, `correlationId`)
  - Last 20 console/unhandled errors
  - Optional screenshot (`html2canvas`, lazy-loaded only when opted in)
- Stored in `feedback_report` (`POST /api/feedback`) and optionally opened as a GitHub Issue (`GITHUB_TOKEN` + `GITHUB_REPO`).

---

## 3. Triage Routine
- **Daily (15 minutes during pilot):** Review **new S1 / S2** reports only in **Problem Reports & Triage** (`feedback-reports` tab, Super Admin only). Assign owner and verify correlation ID against `audit_log` / Sentry (`correlationId:<id>`).
- **Weekly (45 minutes):** Review S3 / S4 reports, assign severity, owner, and target version (`NEW -> CONFIRMED -> IN_PROGRESS -> FIXED (fixedInVersion) / WONT_FIX`).
- **Regression Test Rule:** Every confirmed bug **must** get a regression test before the fix PR is merged. The test name must reference the issue/reference number (e.g. `shouldNotDuplicateInvoice_FB20261203` or `issue142_fixVerification`).

---

## 4. Weekly Triage Report
Run the weekly report generator before the weekly 45-minute triage:
```powershell
node scripts\weekly-feedback-report.mjs 7
```
Reports: opened vs. closed counts, median time to fix by severity, top 5 screens, top 5 error messages, and repeat reports (same cause twice indicates an incomplete fix).
