const fs = require('fs');
const path = require('path');

const EMERALD_GRADIENT = 'linear-gradient(135deg, #065F46 0%, #047857 100%)';
const EMERALD_HOVER = 'linear-gradient(135deg, #047857 0%, #064E3B 100%)';
const THEAD_GRADIENT = 'linear-gradient(180deg, #064E3B 0%, #047857 100%)';

console.log('=== APPLYING UNIVERSAL MASTER GOLD-STANDARD DESIGN ACROSS ALL TABS ===');

// 1. UPDATE payments.component.css
const paymentsCssPath = path.resolve('frontend/src/app/components/features/payments/payments.component.css');
if (fs.existsSync(paymentsCssPath)) {
  let css = fs.readFileSync(paymentsCssPath, 'utf8');

  // Replace table header background
  css = css.replace(/\.enterprise-payments-table\s+thead\s+th\s*\{[^}]*\}/g, `.enterprise-payments-table thead th {
  background: ${THEAD_GRADIENT} !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-bottom: 2px solid #022c22 !important;
  border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
  vertical-align: middle !important;
}`);

  css = css.replace(/color:\s*#0B47D4\s*!important/g, 'color: #065F46 !important');
  css = css.replace(/#0B47D4/g, '#065F46');
  css = css.replace(/rgba\(11,\s*71,\s*212/g, 'rgba(6, 95, 70');

  fs.writeFileSync(paymentsCssPath, css, 'utf8');
  console.log('[UPDATED] payments.component.css');
}

// 2. UPDATE bank.component.css
const bankCssPath = path.resolve('frontend/src/app/components/features/bank/bank.component.css');
if (fs.existsSync(bankCssPath)) {
  let css = fs.readFileSync(bankCssPath, 'utf8');

  css = css.replace(/\.enterprise-table\s+thead\s+th\s*\{[^}]*\}/g, `.enterprise-table thead th {
  background: ${THEAD_GRADIENT} !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-bottom: 2px solid #022c22 !important;
  border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
  vertical-align: middle !important;
}`);

  css = css.replace(/background:\s*var\(--primary,\s*#0B47D4\)\s*!important/g, `background: #d97706 !important`);
  css = css.replace(/#0B47D4/g, '#065F46');
  css = css.replace(/rgba\(11,\s*71,\s*212/g, 'rgba(6, 95, 70');

  fs.writeFileSync(bankCssPath, css, 'utf8');
  console.log('[UPDATED] bank.component.css');
}

// 3. UPDATE production.component.css
const prodCssPath = path.resolve('frontend/src/app/components/features/production/production.component.css');
if (fs.existsSync(prodCssPath)) {
  let css = fs.readFileSync(prodCssPath, 'utf8');

  css = css.replace(/\.sticky-thead\s+tr\s+th\s*\{[^}]*\}/g, `.sticky-thead tr th {
  position: sticky;
  top: 0;
  z-index: 10;
  background: ${THEAD_GRADIENT} !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-bottom: 2px solid #022c22 !important;
  border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
  vertical-align: middle !important;
}`);

  css = css.replace(/\.sortable-th:hover\s*\{[^}]*\}/g, `.sortable-th:hover {
  background: ${EMERALD_HOVER} !important;
  color: #ffffff !important;
}`);

  fs.writeFileSync(prodCssPath, css, 'utf8');
  console.log('[UPDATED] production.component.css');
}

// 4. UPDATE dispatch.component.css
const dispatchCssPath = path.resolve('frontend/src/app/components/features/dispatch/dispatch.component.css');
if (fs.existsSync(dispatchCssPath)) {
  let css = fs.readFileSync(dispatchCssPath, 'utf8');
  css = css.replace(/\.enterprise-dispatch-table\s+th\s*\{[^}]*\}/g, `.enterprise-dispatch-table th {
  background: ${THEAD_GRADIENT} !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-bottom: 2px solid #022c22 !important;
  border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
}`);
  fs.writeFileSync(dispatchCssPath, css, 'utf8');
  console.log('[UPDATED] dispatch.component.css');
}

// 5. UPDATE vendors.component.css
const vendorsCssPath = path.resolve('frontend/src/app/components/features/vendors/vendors.component.css');
if (fs.existsSync(vendorsCssPath)) {
  let css = fs.readFileSync(vendorsCssPath, 'utf8');
  css = css.replace(/\.table-header-row\s+th\s*\{[^}]*\}/g, `.table-header-row th {
  background: ${THEAD_GRADIENT} !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-bottom: 2px solid #022c22 !important;
  border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
}`);
  fs.writeFileSync(vendorsCssPath, css, 'utf8');
  console.log('[UPDATED] vendors.component.css');
}

// 6. UPDATE reports.component.css
const reportsCssPath = path.resolve('frontend/src/app/components/features/reports/reports.component.css');
if (fs.existsSync(reportsCssPath)) {
  let css = fs.readFileSync(reportsCssPath, 'utf8');
  css = css.replace(/\.enterprise-data-table\s+thead\s+th\s*\{[^}]*\}/g, `.enterprise-data-table thead th {
  background: ${THEAD_GRADIENT} !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-bottom: 2px solid #022c22 !important;
  border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
}`);
  fs.writeFileSync(reportsCssPath, css, 'utf8');
  console.log('[UPDATED] reports.component.css');
}

// 7. CRAFT THE MASTER UNIVERSAL DESIGN SYSTEM OVERRIDE
const MASTER_STYLE = `<style id="futane-master-parity-override">
/* =========================================================================
   FUTANE AGRO ERP — UNIVERSAL MASTER GOLD-STANDARD PARITY OVERRIDE
   Matches Gold Standard Reference (Polymer Raw Materials & PP Granules)
   Across 100% of All 23 Tabs
   ========================================================================= */

/* 1. Master Squircle Icon Box with Sheen */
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
  border-radius: 14px !important;
  background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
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
  border-radius: 0 14px 0 80px !important;
  pointer-events: none !important;
}

/* 2. Primary Header Action Button (Deep Emerald Gradient + Sheen) */
.btn-header-primary,
button.btn-primary.btn-header-primary,
button.btn-header-action.btn-primary,
button.btn-header-action.btn-success,
.btn-action-primary,
.header-right-actions button.btn-primary,
.header-right-actions .btn-header-primary {
  background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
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

/* 3. Subnav Tabs (Pills) */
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

/* 4. Density Active State */
.density-btn.active,
.btn-density.active {
  background: #d97706 !important;
  background-color: #d97706 !important;
  color: #ffffff !important;
}

/* 5. Contiguous 100% Emerald Table Headers Across EVERY Table */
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
.sticky-thead,
table thead tr,
.enterprise-table thead tr {
  background: linear-gradient(180deg, #064E3B 0%, #047857 100%) !important;
  background-color: #064E3B !important;
}

table thead th,
.table thead th,
.enterprise-table thead th,
.enterprise-payments-table thead th,
.enterprise-transports-table thead th,
.enterprise-drivers-table thead th,
.enterprise-sales-table thead th,
.enterprise-machines-table thead th,
.enterprise-dispatch-table thead th,
.enterprise-data-table thead th,
.inv-table thead th,
.vendor-data-table thead th,
.modern-table thead th,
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
th.col-th-checkbox,
th.th-checkbox,
th.th-date,
th.th-voucher,
th.th-party,
th.th-invoice,
th.th-mode,
th.th-amount,
th.th-balance,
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
  line-height: 40px !important;
  padding: 0 12px !important;
  border-top: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-bottom: 2px solid #022c22 !important;
  border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
  vertical-align: middle !important;
  box-sizing: border-box !important;
}

table thead th:hover,
th.sortable-th:hover {
  background: linear-gradient(180deg, #047857 0%, #064E3B 100%) !important;
  background-color: #047857 !important;
  color: #ffffff !important;
}

/* 6. Responsive Table Horizontal Flow & Auto Layout (No Text Clipping) */
.table-container,
.table-responsive,
.enterprise-table-container,
.table-wrapper {
  width: 100% !important;
  overflow-x: auto !important;
  -webkit-overflow-scrolling: touch !important;
}

.enterprise-transports-table,
.enterprise-drivers-table,
.enterprise-sales-table,
.enterprise-machines-table,
.enterprise-payments-table,
.enterprise-dispatch-table {
  table-layout: auto !important;
  min-width: 1320px !important;
  width: 100% !important;
}

/* 7. Luxury 30x30 Micro-Action Buttons */
table tbody td .row-actions,
table tbody td.col-actions,
table tbody td.th-actions {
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
  border-radius: 7px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
  font-size: 13px !important;
  transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1) !important;
  cursor: pointer !important;
  border: 1px solid transparent !important;
}

table tbody td .btn-row-action.btn-view,
table tbody td button.btn-view {
  color: #0284c7 !important;
  background: rgba(14, 165, 233, 0.08) !important;
  border-color: rgba(14, 165, 233, 0.22) !important;
}
table tbody td .btn-row-action.btn-view:hover,
table tbody td button.btn-view:hover {
  background: #0284c7 !important;
  color: #ffffff !important;
  box-shadow: 0 4px 10px rgba(2, 132, 199, 0.3) !important;
  transform: translateY(-1px) !important;
}

table tbody td .btn-row-action.btn-edit,
table tbody td button.btn-edit {
  color: #059669 !important;
  background: rgba(16, 185, 129, 0.08) !important;
  border-color: rgba(16, 185, 129, 0.22) !important;
}
table tbody td .btn-row-action.btn-edit:hover,
table tbody td button.btn-edit:hover {
  background: #059669 !important;
  color: #ffffff !important;
  box-shadow: 0 4px 10px rgba(16, 185, 129, 0.3) !important;
  transform: translateY(-1px) !important;
}

table tbody td .btn-row-action.btn-delete,
table tbody td button.btn-delete {
  color: #ef4444 !important;
  background: rgba(239, 68, 68, 0.08) !important;
  border-color: rgba(239, 68, 68, 0.22) !important;
}
table tbody td .btn-row-action.btn-delete:hover,
table tbody td button.btn-delete:hover {
  background: #ef4444 !important;
  color: #ffffff !important;
  box-shadow: 0 4px 10px rgba(239, 68, 68, 0.3) !important;
  transform: translateY(-1px) !important;
}

</style>`;

// 8. INJECT MASTER STYLE INTO frontend/src/index.html & dist/frontend/browser/index.html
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

// 9. ALSO APPEND TO frontend/src/styles.scss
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

// 10. PATCH ALL COMPILED DIST CHUNKS
const distDir = path.resolve('frontend/dist/frontend/browser');
if (fs.existsSync(distDir)) {
  const files = fs.readdirSync(distDir).filter(f => f.endsWith('.js') || f.endsWith('.css'));
  for (const file of files) {
    const p = path.join(distDir, file);
    let code = fs.readFileSync(p, 'utf8');
    let changed = false;

    // Payments chunk table thead background patch
    if (code.includes('.enterprise-payments-table thead th') && code.includes('var(--bg-canvas,#f8fafc)')) {
      code = code.replace(/background:\s*var\(--bg-canvas,\s*#f8fafc\)\s*!important/g, `background:${THEAD_GRADIENT}!important;background-color:#064E3B!important;color:#ffffff!important`);
      changed = true;
    }

    // Sticky thead tr th patch
    if (code.includes('.sticky-thead tr th') && code.includes('var(--bg-hover,#f8fafc)')) {
      code = code.replace(/background:\s*var\(--bg-hover,\s*#f8fafc\)/g, `background:${THEAD_GRADIENT}!important;background-color:#064E3B!important;color:#ffffff!important`);
      changed = true;
    }

    // Enterprise table thead th patch in bank
    if (code.includes('.enterprise-table thead th') && code.includes('var(--bg-canvas,#f8fafc)')) {
      code = code.replace(/background:\s*var\(--bg-canvas,\s*#f8fafc\)/g, `background:${THEAD_GRADIENT}!important;background-color:#064E3B!important;color:#ffffff!important`);
      changed = true;
    }

    // Blue gradient replacements
    if (/#0B47D4\s*0%,\s*#0066FF\s*100%/gi.test(code)) {
      code = code.replace(/#0B47D4\s*0%,\s*#0066FF\s*100%/gi, '065F46 0%, #047857 100%');
      changed = true;
    }

    if (changed) {
      fs.writeFileSync(p, code, 'utf8');
      console.log(`[PATCHED DIST] ${file}`);
    }
  }
}

console.log('=== ALL UNIVERSAL ENHANCEMENTS APPLIED SUCCESSFULLY ===');
