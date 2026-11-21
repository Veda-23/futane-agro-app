import fs from 'fs';

const stylesPath = 'frontend/src/styles.scss';
let css = fs.readFileSync(stylesPath, 'utf8');

const masterRules = `

/* =========================================================================
   FUTANE AGRO ERP — MASTER UNIFORM UI CONTRACT ACROSS ALL 18 TABS
   Strictly replicates the reference UI (Raw Materials Gold Standard)
   ========================================================================= */

/* 1. TOP TOOLBAR: UNIFORM CARD CONTAINER */
.table-toolbar-container,
.table-unified-toolbar,
.party-table-toolbar,
.toolbar-section,
.erp-control-bar,
.inv-toolbar,
.users-toolbar,
.dispatch-module-container .erp-control-bar {
  display: flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 12px !important;
  background: #ffffff !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 10px !important;
  padding: 8px 14px !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03) !important;
  margin-top: 0 !important;
  margin-bottom: 12px !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

/* 2. TOOLBAR LEFT GROUP: 320px SEARCH BOX + FLUSH FILTERS BUTTON */
.toolbar-left-search,
.toolbar-left-group,
.toolbar-left-controls,
.toolbar-left-cluster,
.erp-control-left {
  display: flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  gap: 8px !important;
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 0 !important;
}

.toolbar-search-box,
.search-input-box,
.search-wrapper,
.search-box,
.inv-search-box,
.toolbar-search-wrapper,
.search-input-wrapper,
.erp-search-group,
.erp-search-box {
  position: relative !important;
  display: flex !important;
  align-items: center !important;
  flex: 0 0 320px !important;
  width: 320px !important;
  max-width: 320px !important;
  min-width: 320px !important;
  box-sizing: border-box !important;
  margin: 0 !important;
  padding: 0 !important;
}

.search-input,
.toolbar-search-input,
.inv-search-input,
.erp-search-input,
.search-field {
  width: 100% !important;
  height: 36px !important;
  line-height: 36px !important;
  padding: 0 32px 0 34px !important;
  font-size: 13px !important;
  border: 1px solid #cbd5e1 !important;
  border-radius: 8px !important;
  background: #ffffff !important;
  color: #0f172a !important;
  transition: all 0.15s ease !important;
  box-sizing: border-box !important;
}

.filter-trigger-btn,
.btn-filter,
.btn-filter-trigger {
  height: 36px !important;
  line-height: 34px !important;
  padding: 0 14px !important;
  border-radius: 8px !important;
  border: 1px solid #cbd5e1 !important;
  background: #ffffff !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  white-space: nowrap !important;
  cursor: pointer !important;
  box-sizing: border-box !important;
}

/* Green Icons */
.search-icon,
.inv-search-icon,
.erp-search-icon,
.toolbar-search-box i.bi-search,
.search-input-box i.bi-search,
.toolbar-search-wrapper i.bi-search,
.erp-search-group i.bi-search,
.filter-trigger-btn i,
.btn-filter i,
.filter-popover-wrapper button i,
.columns-dropdown-wrap i,
.col-manager-dropdown-wrapper i,
.btn-cols i,
.erp-dropdown > button i {
  color: #059669 !important;
}

/* 3. TOOLBAR RIGHT GROUP: DENSITY SWITCHER + COLUMNS BUTTON */
.toolbar-right-controls,
.toolbar-right-group,
.toolbar-right-cluster,
.erp-control-right {
  display: flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  gap: 8px !important;
  margin-left: auto !important;
  flex-shrink: 0 !important;
  padding: 0 !important;
}

/* 4. TABLE CONTAINER: UNIFORM CARD CONTAINER (NO NESTED DOUBLE BORDERS) */
.table-container,
.table-wrapper-custom,
.erp-table-scroll,
.table-responsive-wrapper,
.table-content-wrap,
.table-responsive {
  background: #ffffff !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 10px !important;
  overflow: hidden !important;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03) !important;
  margin-top: 0 !important;
  margin-bottom: 16px !important;
}

/* Eliminate all outer wrappers that cause double borders or awkward gaps */
.glass-panel.table-surface,
.glass-panel.table-panel-card,
.inv-main-panel,
.table-surface,
.table-panel-card,
.expenses-table-card,
.bank-table-card,
.party-table-card,
.vendors-table-card,
.erp-panel-card {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 0 !important;
  margin: 0 !important;
}

/* 5. STRICT 42px UNIFORM TABLE HEADER WITH ZERO CLIPPING */
table thead,
.table thead,
table thead tr,
.table thead tr,
table thead th,
.table thead th,
.enterprise-table thead th,
.modern-table thead th,
.inv-table thead th,
.vendor-data-table thead th,
.enterprise-data-table thead th,
.erp-table thead th {
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  box-sizing: border-box !important;
  background: #f8fafc !important;
  color: #475569 !important;
  font-size: 11px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.03em !important;
  border-bottom: 2px solid #e2e8f0 !important;
  border-top: none !important;
  border-left: none !important;
  border-right: none !important;
  padding: 0 12px !important;
  vertical-align: middle !important;
  white-space: nowrap !important;
  overflow: visible !important;
  text-overflow: clip !important;
}

table thead th .th-content,
.table thead th .th-content,
.sortable-th .th-content,
th .th-content,
th .th-content span {
  display: flex !important;
  align-items: center !important;
  overflow: visible !important;
  text-overflow: clip !important;
  white-space: nowrap !important;
}

/* Specific generous min-widths for previously truncated headers */
.th-staff, .td-staff { min-width: 190px !important; }
.th-designation, .td-designation { min-width: 170px !important; }
.th-contact, .td-contact { min-width: 150px !important; }
.th-salary, .td-salary { min-width: 140px !important; }
.th-date, .td-date { min-width: 140px !important; }
.th-type, .td-type { min-width: 140px !important; }
.th-compliance, .td-compliance { min-width: 130px !important; }
.th-actions, .td-actions { min-width: 120px !important; }
.th-manifest { min-width: 130px !important; }

/* Hide any residual action dots inside table headers */
.column-header-action-trigger {
  display: none !important;
  visibility: hidden !important;
  width: 0 !important;
  height: 0 !important;
  pointer-events: none !important;
}

/* 6. UNIFORM 30x30px PASTEL ACTION BUTTONS ACROSS ALL TABS */
.action-btn-group,
.row-actions-group,
.row-actions,
.enterprise-row-actions,
.table-actions-cell,
.action-buttons-group,
.action-buttons,
.action-buttons-wrap {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  flex-wrap: nowrap !important;
  white-space: nowrap !important;
  margin: 0 auto !important;
}

.btn-row-action,
.row-actions-group button,
.row-actions button,
.enterprise-row-actions button,
.table-actions-cell button,
.action-buttons-group button,
.action-buttons button,
.action-btn-group button,
.action-buttons-wrap button,
td .btn-icon-action,
td .btn-action-icon,
td .btn-table-action,
td .view-icon,
td .edit-icon,
td .delete-icon,
td .btn-inspect,
td .btn-view,
td .btn-edit,
td .btn-delete {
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
  margin: 0 !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1) !important;
  box-sizing: border-box !important;
  outline: none !important;
  font-size: 13px !important;
}

/* View: Sky Blue */
td .btn-view,
td .btn-inspect,
td .btn-action-view,
td button[title*="View" i],
td button[aria-label*="View" i],
td button[title*="Inspect" i],
td button[title*="Dossier" i] {
  background: #e0f2fe !important;
  border: 1px solid rgba(2, 132, 199, 0.2) !important;
  color: #0284c7 !important;
}
td .btn-view:hover,
td .btn-inspect:hover,
td .btn-action-view:hover,
td button[title*="View" i]:hover,
td button[aria-label*="View" i]:hover,
td button[title*="Inspect" i]:hover,
td button[title*="Dossier" i]:hover {
  background: #0284c7 !important;
  border-color: #0284c7 !important;
  color: #ffffff !important;
  transform: translateY(-1px) !important;
  box-shadow: 0 2px 4px rgba(2, 132, 199, 0.25) !important;
}

/* Edit: Warm Amber */
td .btn-edit,
td .btn-adjust,
td .btn-action-edit,
td button[title*="Edit" i],
td button[aria-label*="Edit" i],
td button[title*="Adjust" i] {
  background: #fef3c7 !important;
  border: 1px solid rgba(217, 119, 6, 0.2) !important;
  color: #d97706 !important;
}
td .btn-edit:hover,
td .btn-adjust:hover,
td .btn-action-edit:hover,
td button[title*="Edit" i]:hover,
td button[aria-label*="Edit" i]:hover,
td button[title*="Adjust" i]:hover {
  background: #d97706 !important;
  border-color: #d97706 !important;
  color: #ffffff !important;
  transform: translateY(-1px) !important;
  box-shadow: 0 2px 4px rgba(217, 119, 6, 0.25) !important;
}

/* Delete: Soft Rose */
td .btn-delete,
td .btn-action-delete,
td button[title*="Delete" i],
td button[aria-label*="Delete" i],
td button[title*="Remove" i] {
  background: #fee2e2 !important;
  border: 1px solid rgba(225, 29, 72, 0.2) !important;
  color: #e11d48 !important;
}
td .btn-delete:hover,
td .btn-action-delete:hover,
td button[title*="Delete" i]:hover,
td button[aria-label*="Delete" i]:hover,
td button[title*="Remove" i]:hover {
  background: #e11d48 !important;
  border-color: #e11d48 !important;
  color: #ffffff !important;
  transform: translateY(-1px) !important;
  box-shadow: 0 2px 4px rgba(225, 29, 72, 0.25) !important;
}

/* Pay / Salary / Print: Soft Emerald */
td .btn-pay,
td .btn-salary,
td .btn-print,
td button[title*="Pay" i],
td button[title*="Print" i] {
  background: #dcfce7 !important;
  border: 1px solid rgba(5, 150, 105, 0.2) !important;
  color: #059669 !important;
}
td .btn-pay:hover,
td .btn-salary:hover,
td .btn-print:hover,
td button[title*="Pay" i]:hover,
td button[title*="Print" i]:hover {
  background: #059669 !important;
  border-color: #059669 !important;
  color: #ffffff !important;
  transform: translateY(-1px) !important;
  box-shadow: 0 2px 4px rgba(5, 150, 105, 0.25) !important;
}
`;

fs.writeFileSync(stylesPath, css + masterRules, 'utf8');
console.log('Successfully appended Master Uniform UI Contract to frontend/src/styles.scss');

