# Popup Component Standardization — Futane Agro ERP

**Master Form Reference:** `ui_popups_audit.pdf` Page 13 (Inventory Add Modal)  
**Shared Shell:** `.modal-backdrop-custom` + `.modal-dialog-box` / `.erp-drawer` in `frontend/src/styles.scss`

## Measured Modal Conformance (`1366x800` Viewport)
| Module | Trigger | Width × Height | Header / Footer | Fits Viewport |
|---|---|---|---|---|
| Monthly Summary | `+ Add Summary` | `720 × 426 px` | Standard | **PASS** |
| Machines | `Register Factory Machine` | `780 × 531 px` | `74px` / `61px` | **PASS** |
| Raw Materials | `Log Procurement Batch` | `780 × 532 px` | `74px` / `61px` | **PASS** |
| Vendors | `Register Supplier` | `780 × 524 px` | `78px` / `61px` | **PASS** |
| Sales | `New Sales Order` | `720 × 607 px` | `73px` / Action bar | **PASS** |
| Dispatch | `Create Manifest` | `880 × 585 px` | `73px` / `61px` | **PASS** |

- All tested modals dismiss cleanly via `Escape` / `Cancel` without leaving stale backdrops.
- Popover/button accessible-name audit: `0` icon-only buttons missing `aria-label` or `title`.
