const fs = require('fs');
const path = require('path');

const masterCss = `
/* =========================================================================
   UNIVERSAL FUTANE AGRO DESIGN SYSTEM PARITY — ALL 23 TABS
   Unified Brand Emerald Identity, Zero Split Table Headers, Auto Layout
   ========================================================================= */

/* 1. Universal Page Header Icon Badge */
.header-icon-box,
.header-icon-wrap,
.header-left-col .header-icon-box,
.header-left-group .header-icon-box,
.stable-page-header .header-icon-box {
  width: 44px !important;
  height: 44px !important;
  min-width: 44px !important;
  min-height: 44px !important;
  border-radius: 14px !important;
  background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
  color: #ffffff !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  font-size: 22px !important;
  box-shadow: 0 4px 14px rgba(6, 95, 70, 0.28) !important;
  flex-shrink: 0 !important;
  position: relative !important;
  overflow: hidden !important;
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
}

.header-icon-box::after,
.header-icon-wrap::after {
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

.header-icon-box:hover,
.header-icon-wrap:hover {
  transform: scale(1.05) rotate(1deg) !important;
}

/* 2. Universal Primary Header Action Button */
.btn-header-primary,
button.btn-primary.btn-header-primary,
button.btn-header-action.btn-primary,
button.btn-header-action.btn-success,
.btn-action-primary,
.btn-add-new {
  background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
  color: #ffffff !important;
  border: 1px solid transparent !important;
  box-shadow: 0 4px 14px rgba(6, 95, 70, 0.32) !important;
}

.btn-header-primary:hover:not(:disabled),
button.btn-primary.btn-header-primary:hover:not(:disabled),
button.btn-header-action.btn-primary:hover:not(:disabled),
button.btn-header-action.btn-success:hover:not(:disabled),
.btn-action-primary:hover:not(:disabled),
.btn-add-new:hover:not(:disabled) {
  background: linear-gradient(135deg, #047857 0%, #064E3B 100%) !important;
  box-shadow: 0 6px 18px rgba(6, 95, 70, 0.42) !important;
  transform: translateY(-1px) !important;
}

/* 3. Universal 100% Emerald Table Headers — ZERO White/Split Column Glitches */
table thead,
.table thead,
.enterprise-table thead,
.enterprise-transports-table thead,
.enterprise-drivers-table thead,
.enterprise-sales-table thead,
.enterprise-machines-table thead,
.users-directory-table thead,
table thead tr,
.enterprise-table thead tr {
  background: linear-gradient(180deg, #064E3B 0%, #047857 100%) !important;
  background-color: #064E3B !important;
}

table thead th,
.table thead th,
.enterprise-table thead th,
.enterprise-transports-table thead th,
.enterprise-drivers-table thead th,
.enterprise-sales-table thead th,
.enterprise-machines-table thead th,
.users-directory-table thead th,
table th,
th.col-status,
th.col-actions,
th.col-settlement,
th.sortable-th,
th.th-actions,
th.th-status,
th.cell-actions,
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

/* 4. Table Containers & Auto Layout — No Squished / Ellipsed Header Text */
.table-container,
.table-responsive,
.enterprise-table-container {
  width: 100% !important;
  overflow-x: auto !important;
  -webkit-overflow-scrolling: touch !important;
}

.enterprise-transports-table,
.enterprise-drivers-table,
.enterprise-sales-table,
.enterprise-machines-table {
  table-layout: auto !important;
  min-width: 1320px !important;
  width: 100% !important;
}

/* 5. Luxury Micro-Action Buttons in Table Cells */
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
`;

// 1. Update frontend/src/styles.scss
const stylesScssPath = path.resolve('frontend/src/styles.scss');
if (fs.existsSync(stylesScssPath)) {
  let content = fs.readFileSync(stylesScssPath, 'utf8');
  if (!content.includes('UNIVERSAL FUTANE AGRO DESIGN SYSTEM PARITY')) {
    content += '\n' + masterCss;
    fs.writeFileSync(stylesScssPath, content, 'utf8');
    console.log('Appended master parity styles to frontend/src/styles.scss');
  } else {
    console.log('styles.scss already contains master parity styles');
  }
}

// 2. Update frontend/dist/frontend/browser/styles-2NXL3JDF.css
const distCssPath = path.resolve('frontend/dist/frontend/browser/styles-2NXL3JDF.css');
if (fs.existsSync(distCssPath)) {
  let content = fs.readFileSync(distCssPath, 'utf8');
  if (!content.includes('UNIVERSAL FUTANE AGRO DESIGN SYSTEM PARITY')) {
    content += '\n' + masterCss;
    fs.writeFileSync(distCssPath, content, 'utf8');
    console.log('Appended master parity styles to dist styles-2NXL3JDF.css');
  }
}

// 3. Inject directly into index.html files before </head>
const htmlSnippet = `\n<style id="futane-master-parity-override">\n${masterCss}\n</style>\n`;
const htmlFiles = [
  'frontend/src/index.html',
  'frontend/dist/frontend/browser/index.html'
];

for (const f of htmlFiles) {
  const p = path.resolve(f);
  if (fs.existsSync(p)) {
    let html = fs.readFileSync(p, 'utf8');
    html = html.replace(/<style id="futane-master-parity-override">[\s\S]*?<\/style>/g, '');
    html = html.replace('</head>', htmlSnippet + '</head>');
    fs.writeFileSync(p, html, 'utf8');
    console.log(`Injected master parity override into ${f}`);
  }
}
