# Responsive & Accessibility Report — Futane Agro ERP

## 1. Responsive Viewport Matrix (`docOverflowX === false` = PASS)
| Viewport | Horizontal Overflow | Result |
|---|---|---|
| `1920 x 1080` | `false` | **PASS** |
| `1440 x 900` | `false` | **PASS** |
| `1366 x 768` | `false` | **PASS** |
| `1280 x 720` | `false` | **PASS** |
| `1024 x 768` | `false` | **PASS** |
| `768 x 1024` | `false` | **PASS** |
| `390 x 844` | `false` | **PASS** |

## 2. Accessibility Audit
- **Icon-only buttons without accessible name (`aria-label` or `title`):** `0` (`ICON_MISSING_NAME: 0`).
- **Keyboard `Escape` modal dismissal:** Verified on `Machines`, `Raw Materials`, `Vendors`, `Sales`, `Dispatch`.
- **Open Low-Severity Finding (`UI-A11Y-001`):** `9` inputs across `Machines` (`5`), `Dispatch` (`2`), `Raw Materials` (`1`), and `Vendors` (`1`) modals rely on placeholders without explicit `<label for>` or `aria-label`.
