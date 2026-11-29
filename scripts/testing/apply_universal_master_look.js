const fs = require('fs');
const path = require('path');

const EMERALD_GRADIENT = 'linear-gradient(135deg, #065F46 0%, #047857 100%)';
const EMERALD_HOVER = 'linear-gradient(135deg, #047857 0%, #064E3B 100%)';
const THEAD_GRADIENT = 'linear-gradient(180deg, #064E3B 0%, #047857 100%)';

console.log('=== APPLYING UNIVERSAL MASTER GOLD-STANDARD DESIGN ACROSS ALL TABS ===');

// Craft the comprehensive Master Style that strictly enforces Reference Image 1 & 2
const MASTER_STYLE = `<style id="futane-master-parity-override">
/* =========================================================================
   FUTANE AGRO ERP — UNIVERSAL MASTER GOLD-STANDARD PARITY OVERRIDE
   Strict Parity with Reference Images:
   Image 1: 42px Dark Emerald Thead + Rounded Top Corners (10px) + White Bold Headings
   Image 2: Uniform Totals (tfoot) + Single-Container 52px Pagination Bar with Amber Page Active
   Zero Unnecessary Cards / Banners / Double Outlines
   ========================================================================= */

/* ── 0. ELIMINATE UNNECESSARY CARDS, ALERT BANNERS & NESTED OUTLINES ── */
.mach-alert-banner,
.unnecessary-banner,
.unnecessary-alert-card {
  display: none !important;
  height: 0 !important;
  max-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  border: none !important;
}

.erp-table-panel,
.transports-ledger-section,
.table-section,
.card-table-wrapper,
.ledger-table-wrapper {
  border: none !important;
  box-shadow: none !important;
  background: transparent !important;
  padding: 0 !important;
}

/* ── 1. UNIFIED PAGE HEADER ICON PODS (44x44 Emerald Squircle with Sheen) ── */
.header-icon-box,
.header-left-col .header-icon-box,
.page-header-icon,
.module-header-icon,
.erp-header-icon,
.raw-materials-page-header .header-icon-box,
.production-page-header .header-icon-box,
.inventory-page-header .header-icon-box,
.machines-page-header .header-icon-box,
.transports-page-header .header-icon-box,
.drivers-page-header .header-icon-box,
.sales-page-header .header-icon-box,
.dispatch-page-header .header-icon-box,
.payments-page-header .header-icon-box,
.invoices-page-header .header-icon-box,
.parties-page-header .header-icon-box,
.vendors-page-header .header-icon-box,
.bank-page-header .header-icon-box,
.expenses-page-header .header-icon-box,
.salaries-page-header .header-icon-box,
.employees-page-header .header-icon-box,
.reports-page-header .header-icon-box,
.analytics-page-header .header-icon-box,
.audit-logs-page-header .header-icon-box,
.settings-page-header .header-icon-box {
  width: 44px !important;
  height: 44px !important;
  min-width: 44px !important;
  min-height: 44px !important;
  border-radius: 12px !important;
  background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  font-size: 22px !important;
  box-shadow: 0 4px 14px rgba(6, 95, 70, 0.28) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  position: relative !important;
  overflow: hidden !important;
  flex-shrink: 0 !important;
}

.header-icon-box::after,
.page-header-icon::after {
  content: '' !important;
  position: absolute !important;
  top: 0 !important;
  right: 0 !important;
  width: 60% !important;
  height: 50% !important;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.35) 0%, rgba(255, 255, 255, 0) 100%) !important;
  border-radius: 0 12px 0 80px !important;
  pointer-events: none !important;
}

/* ── 2. PRIMARY HEADER ACTION BUTTONS (Emerald Gradient + Sheen) ── */
.btn-header-primary,
button.btn-primary.btn-header-primary,
button.btn-header-action.btn-primary,
button.btn-header-action.btn-success,
.btn-action-primary,
.header-right-actions button.btn-primary,
.header-right-actions .btn-header-primary {
  background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  border: 1px solid transparent !important;
  box-shadow: 0 4px 14px rgba(6, 95, 70, 0.32) !important;
  border-radius: 8px !important;
  font-weight: 600 !important;
  font-size: 13px !important;
  height: 38px !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 7px !important;
  padding: 0 16px !important;
  cursor: pointer !important;
}

.btn-header-primary:hover:not(:disabled),
button.btn-primary.btn-header-primary:hover:not(:disabled),
button.btn-header-action.btn-primary:hover:not(:disabled),
.btn-action-primary:hover:not(:disabled),
.header-right-actions button.btn-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #047857 0%, #064E3B 100%) !important;
  box-shadow: 0 6px 18px rgba(6, 95, 70, 0.42) !important;
  transform: translateY(-1px) !important;
}

/* ── 3. SUBNAV TABS & DENSITY ACTIVE STATE ── */
.subnav-tab-btn.active,
.subnav-tabs-group .subnav-tab-btn.active,
.filter-tab-pill.active,
.tab-pill.active {
  background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
  color: #ffffff !important;
  border-color: transparent !important;
  font-weight: 700 !important;
  box-shadow: 0 4px 14px rgba(6, 95, 70, 0.32) !important;
}

.subnav-tab-btn.active i,
.subnav-tab-btn.active span {
  color: #ffffff !important;
}

.density-btn.active,
.btn-density.active {
  background: #d97706 !important;
  background-color: #d97706 !important;
  color: #ffffff !important;
}

/* ── 4. TABLE CONTAINER: ROUNDED TOP (10px) & CLEAN BORDER ── */
.table-container,
.table-responsive,
.enterprise-table-container,
.table-wrapper {
  width: 100% !important;
  overflow-x: auto !important;
  -webkit-overflow-scrolling: touch !important;
  border-radius: 10px !important;
  border: 1px solid #e2e8f0 !important;
  background: #ffffff !important;
  margin-bottom: 12px !important;
}

/* ── 5. TABLE HEADER: EXACT 42px HEIGHT + CONTINUOUS EMERALD GRADIENT + ROUNDED CORNERS (IMAGE 1) ── */
table thead,
.table thead,
.enterprise-table thead,
.enterprise-payments-table thead,
.enterprise-transports-table thead,
.enterprise-drivers-table thead,
.enterprise-sales-table thead,
.enterprise-machines-table thead,
.enterprise-dispatch-table thead,
.enterprise-data-table thead,
.inv-table thead,
.vendor-data-table thead,
.modern-table thead,
.sticky-thead {
  background: linear-gradient(180deg, #064E3B 0%, #047857 100%) !important;
  background-color: #064E3B !important;
  border-top-left-radius: 10px !important;
  border-top-right-radius: 10px !important;
}

table thead tr,
.table thead tr,
.enterprise-table thead tr,
.enterprise-transports-table thead tr,
.enterprise-drivers-table thead tr,
.enterprise-dispatch-table thead tr,
.enterprise-sales-table thead tr,
.enterprise-machines-table thead tr,
.enterprise-breakdowns-table thead tr,
.enterprise-payments-table thead tr,
.enterprise-raw-table thead tr,
.enterprise-vendors-table thead tr {
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  box-sizing: border-box !important;
}

table thead th,
.table thead th,
.enterprise-table thead th,
.enterprise-payments-table thead th,
.enterprise-payments-table th,
.enterprise-transports-table thead th,
.enterprise-transports-table th,
.enterprise-drivers-table thead th,
.enterprise-drivers-table th,
.enterprise-sales-table thead th,
.enterprise-sales-table th,
.enterprise-machines-table thead th,
.enterprise-machines-table th,
.enterprise-breakdowns-table thead th,
.enterprise-breakdowns-table th,
.enterprise-dispatch-table thead th,
.enterprise-dispatch-table th,
.enterprise-data-table thead th,
.enterprise-data-table th,
.inv-table thead th,
.vendor-data-table thead th,
.vendor-data-table th,
.enterprise-vendors-table thead th,
.enterprise-vendors-table th,
.enterprise-raw-table thead th,
.enterprise-raw-table th,
.modern-table thead th,
.modern-table th,
.sticky-thead tr th,
.sticky-thead th,
.table-header-row th,
table th,
th.col-status,
th.col-actions,
th.col-settlement,
th.sortable-th,
th.th-actions,
th.th-status,
th.cell-actions,
th.table-action-col,
th.col-th-checkbox,
th.th-checkbox,
th.th-date,
th.th-voucher,
th.th-party,
th.th-invoice,
th.th-mode,
th.th-amount,
th.th-balance,
th.th-manifest,
th.th-consignee,
th.th-vehicle,
th.th-driver,
th.th-destination,
th.col-date,
th.col-truck,
th.col-rent,
th.col-advance,
th.col-balance,
th.col-driver,
th.col-mobile,
th.col-dl,
th.col-depot,
th.col-trips,
th.col-earnings,
th:last-child {
  background: linear-gradient(180deg, #064E3B 0%, #047857 100%) !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  padding-left: 10px !important;
  padding-right: 10px !important;
  border: none !important;
  border-top: none !important;
  border-right: none !important;
  border-left: none !important;
  border-bottom: 2px solid #022c22 !important;
  vertical-align: middle !important;
  box-sizing: border-box !important;
  white-space: nowrap !important;
  overflow: visible !important;
  text-overflow: clip !important;
}

/* Rounded top header corners matching Image 1 */
table thead th:first-child,
.table thead th:first-child,
.enterprise-table thead th:first-child,
.modern-table thead th:first-child,
.sticky-thead tr th:first-child,
th.col-th-checkbox,
th.th-checkbox {
  border-top-left-radius: 9px !important;
}

table thead th:last-child,
.table thead th:last-child,
.enterprise-table thead th:last-child,
.modern-table thead th:last-child,
.sticky-thead tr th:last-child,
th.col-actions,
th.th-actions,
th.table-action-col {
  border-top-right-radius: 9px !important;
  border-right: none !important;
}

table thead th:hover,
th.sortable-th:hover {
  background: linear-gradient(180deg, #047857 0%, #064E3B 100%) !important;
  background-color: #047857 !important;
  color: #ffffff !important;
}

table thead th i,
th.sortable-th i {
  color: rgba(255, 255, 255, 0.75) !important;
}

/* Checkbox alignment in table header */
table thead th input[type="checkbox"],
th.th-checkbox input[type="checkbox"],
th.col-th-checkbox input[type="checkbox"] {
  width: 15px !important;
  height: 15px !important;
  border-radius: 3px !important;
  accent-color: #047857 !important;
  cursor: pointer !important;
  vertical-align: middle !important;
}

/* ── 6. TABLE TOTALS ROW (TFOOT) (IMAGE 2) ── */
table tfoot,
.table tfoot,
.enterprise-table tfoot {
  background: #ffffff !important;
  background-color: #ffffff !important;
}

table tfoot tr,
.table tfoot tr,
.enterprise-table tfoot tr {
  height: 44px !important;
  min-height: 44px !important;
  background: #ffffff !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: 1px solid #e2e8f0 !important;
}

table tfoot td,
.table tfoot td,
.enterprise-table tfoot td {
  height: 44px !important;
  padding: 0 12px !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: 1px solid #e2e8f0 !important;
  vertical-align: middle !important;
  font-size: 12.5px !important;
  font-weight: 700 !important;
  color: #0f172a !important;
  background: #ffffff !important;
}

/* ── 7. TABLE PAGINATION FOOTER: EXACT 52px HEIGHT + SINGLE CLEAN CONTAINER (IMAGE 2) ── */
.erp-table-footer,
.table-pagination,
.table-pagination-footer,
.pagination-wrapper,
.erp-pagination {
  height: 52px !important;
  min-height: 52px !important;
  max-height: 52px !important;
  padding: 0 16px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  background: #ffffff !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 8px !important;
  margin: 12px 0 16px 0 !important;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04) !important;
  box-sizing: border-box !important;
}

.erp-footer-info,
.table-pagination-info,
.pagination-info,
.erp-pagination-info {
  font-size: 13px !important;
  color: #475569 !important;
  font-weight: 500 !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
}

.erp-footer-info strong,
.table-pagination-info strong,
.pagination-info strong,
.erp-pagination-info strong {
  font-weight: 700 !important;
  color: #0f172a !important;
}

.erp-footer-controls,
.table-pagination-controls,
.pagination-controls,
.erp-pagination-controls {
  display: inline-flex !important;
  align-items: center !important;
  gap: 14px !important;
}

.erp-rows-selector,
.page-size-selector {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  font-size: 13px !important;
  color: #475569 !important;
  font-weight: 500 !important;
}

.erp-rows-select,
.page-size-selector select {
  height: 32px !important;
  min-height: 32px !important;
  max-height: 32px !important;
  padding: 0 8px !important;
  border: 1px solid #cbd5e1 !important;
  border-radius: 6px !important;
  background: #ffffff !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  color: #0f172a !important;
  cursor: pointer !important;
  outline: none !important;
  box-sizing: border-box !important;
}

.erp-rows-select:focus,
.page-size-selector select:focus {
  border-color: #047857 !important;
  box-shadow: 0 0 0 2px rgba(4, 120, 87, 0.2) !important;
}

.erp-page-buttons,
.pagination-buttons {
  display: inline-flex !important;
  align-items: center !important;
  gap: 8px !important;
}

.erp-page-nav-btn,
.pagination-btn,
.btn-page-nav {
  height: 32px !important;
  min-height: 32px !important;
  max-height: 32px !important;
  padding: 0 12px !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 6px !important;
  background: #ffffff !important;
  color: #334155 !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 4px !important;
  cursor: pointer !important;
  transition: all 0.15s ease !important;
  box-sizing: border-box !important;
}

.erp-page-nav-btn:hover:not(:disabled),
.pagination-btn:hover:not(:disabled) {
  background: #f1f5f9 !important;
  border-color: #cbd5e1 !important;
  color: #0f172a !important;
}

.erp-page-nav-btn:disabled,
.pagination-btn:disabled {
  opacity: 0.4 !important;
  cursor: not-allowed !important;
  background: #f8fafc !important;
  border-color: #e2e8f0 !important;
  color: #94a3b8 !important;
}

.erp-page-counter,
.page-indicator,
.pagination-counter {
  font-size: 13px !important;
  color: #475569 !important;
  font-weight: 500 !important;
  margin: 0 4px !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
}

.erp-page-counter strong,
.page-indicator strong,
.pagination-counter strong {
  color: #0f172a !important;
  font-weight: 700 !important;
}

/* Orange/Amber active page highlight matching Image 2 */
.erp-page-counter strong:first-of-type,
.page-indicator strong:first-of-type,
.pagination-counter strong:first-of-type {
  color: #ea580c !important;
}

/* ── 8. LUXURY 30x30 MICRO-ACTION BUTTONS (IMAGE 2) ── */
table tbody td .row-actions,
table tbody td.col-actions,
table tbody td.th-actions,
table tbody td.cell-actions {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
}

table tbody td .btn-row-action,
table tbody td .btn-action-audit,
table tbody td.col-actions button,
table tbody td.cell-actions button {
  width: 30px !important;
  height: 30px !important;
  min-width: 30px !important;
  max-width: 30px !important;
  min-height: 30px !important;
  max-height: 30px !important;
  border-radius: 8px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
  font-size: 13.5px !important;
  transition: all 0.15s ease-in-out !important;
  cursor: pointer !important;
  border: 1px solid transparent !important;
}

table tbody td .btn-row-action.btn-view,
table tbody td button.btn-view,
table tbody td .btn-action-view,
table tbody td .view-icon {
  color: #059669 !important;
  background: #ecfdf5 !important;
  border: 1px solid rgba(5, 150, 105, 0.25) !important;
}
table tbody td .btn-row-action.btn-view:hover,
table tbody td button.btn-view:hover {
  background: #d1fae5 !important;
  color: #047857 !important;
  border-color: rgba(5, 150, 105, 0.45) !important;
  box-shadow: 0 2px 6px rgba(5, 150, 105, 0.2) !important;
  transform: translateY(-1px) !important;
}

table tbody td .btn-row-action.btn-edit,
table tbody td button.btn-edit,
table tbody td .btn-action-edit,
table tbody td .edit-icon {
  color: #d97706 !important;
  background: #fef3c7 !important;
  border: 1px solid rgba(217, 119, 6, 0.25) !important;
}
table tbody td .btn-row-action.btn-edit:hover,
table tbody td button.btn-edit:hover {
  background: #fde68a !important;
  color: #b45309 !important;
  border-color: rgba(217, 119, 6, 0.45) !important;
  box-shadow: 0 2px 6px rgba(217, 119, 6, 0.2) !important;
  transform: translateY(-1px) !important;
}

table tbody td .btn-row-action.btn-delete,
table tbody td button.btn-delete,
table tbody td .btn-action-delete,
table tbody td .delete-icon {
  color: #e11d48 !important;
  background: #ffe4e6 !important;
  border: 1px solid rgba(225, 29, 72, 0.25) !important;
}
table tbody td .btn-row-action.btn-delete:hover,
table tbody td button.btn-delete:hover {
  background: #fecdd3 !important;
  color: #be123c !important;
  border-color: rgba(225, 29, 72, 0.45) !important;
  box-shadow: 0 2px 6px rgba(225, 29, 72, 0.2) !important;
  transform: translateY(-1px) !important;
}

</style>`;

// 9. INJECT MASTER STYLE INTO frontend/src/index.html & dist/frontend/browser/index.html
function injectMasterStyle(filePath) {
  if (!fs.existsSync(filePath)) return;
  let html = fs.readFileSync(filePath, 'utf8');

  if (html.includes('id="futane-master-parity-override"')) {
    html = html.replace(/<style id="futane-master-parity-override">[\s\S]*?<\/style>/, MASTER_STYLE);
  } else {
    html = html.replace('</head>', `${MASTER_STYLE}\n</head>`);
  }

  fs.writeFileSync(filePath, html, 'utf8');
  console.log(`[INJECTED] ${filePath}`);
}

injectMasterStyle(path.resolve('frontend/src/index.html'));
injectMasterStyle(path.resolve('frontend/dist/frontend/browser/index.html'));

// 10. ALSO APPEND TO frontend/src/styles.scss
const stylesScssPath = path.resolve('frontend/src/styles.scss');
if (fs.existsSync(stylesScssPath)) {
  let scss = fs.readFileSync(stylesScssPath, 'utf8');
  const marker = '/* === FUTANE-MASTER-PARITY-OVERRIDE === */';
  const cleanMasterCss = MASTER_STYLE.replace(/<style[^>]*>/, '').replace(/<\/style>/, '');

  if (scss.includes(marker)) {
    const idx = scss.indexOf(marker);
    scss = scss.substring(0, idx) + marker + '\n' + cleanMasterCss;
  } else {
    scss += '\n\n' + marker + '\n' + cleanMasterCss;
  }
  fs.writeFileSync(stylesScssPath, scss, 'utf8');
  console.log('[UPDATED] frontend/src/styles.scss');
}

console.log('=== ALL MASTER PARITY ENHANCEMENTS APPLIED SUCCESSFULLY ===');
