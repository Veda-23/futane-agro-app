# Final Regression Report — Futane Agro ERP

**Branch:** `uat` | **Date:** 2026-12-17

## 1. Build & Compilation Results
- **Angular UAT Production Build (`npm --prefix frontend run build`):** **PASS** (`exit code 0`, `37.579s`, initial transfer `443.46 kB`).
- **Backend Compile (`.\backend\mvnw.cmd -f backend/pom.xml test-compile`):** **PASS** (`exit code 0`, `31s`).

## 2. Live Browser Regression Results
- **Modules Audited:** `25/25` (`CONSOLE_ERRORS: 0`, `API_ERRORS: 0`).
- **Responsive Breakpoints (`1920x1080`, `1440x900`, `1366x768`, `1280x720`, `1024x768`, `768x1024`, `390x844`):** `7/7` **PASS** (`docOverflowX: false`).
- **Languages (`EN`, `MR`, `HI`):** `3/3` **PASS** (`0` overflow).
- **Dark Mode:** **PASS** (`Production` & `Salaries` toolbars/buttons verified `rgb(30, 52, 45)`).
- **Print & PDF (`Reports & Export` 8/8 sub-tabs):** **PASS** (`680px` A4 fit, all 8 PDFs generated).

## 3. Remaining Non-Blocking Items
- `UI-A11Y-001` (Low): 9 placeholder-only modal inputs in `Machines` (5), `Dispatch` (2), `Raw Materials` (1), and `Vendors` (1) lack explicit `<label for>` or `aria-label`.
- Backend EC2 deployment note: `SecurityConfig.java` (`Access-Control-Max-Age: 86400L`) requires rebuilding/restarting the Spring Boot JAR on EC2 to take effect remotely.
