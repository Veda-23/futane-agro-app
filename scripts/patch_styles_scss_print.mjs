import fs from 'fs';

const stylesPath = 'frontend/src/styles.scss';
let content = fs.readFileSync(stylesPath, 'utf8');

const startMarker = `/* ──────────────────────────────────────────────────────────────────────────\n   14. PRINT STYLESHEET\n   ────────────────────────────────────────────────────────────────────────── */`;
const startMarkerCRLF = `/* ──────────────────────────────────────────────────────────────────────────\r\n   14. PRINT STYLESHEET\r\n   ────────────────────────────────────────────────────────────────────────── */`;

const isCRLF = content.includes(startMarkerCRLF);
const marker = isCRLF ? startMarkerCRLF : startMarker;

const endMarker = `/* ──────────────────────────────────────────────────────────────────────────\n   15. ENTERPRISE TOAST & NOTIFICATION SYSTEM`;
const endMarkerCRLF = `/* ──────────────────────────────────────────────────────────────────────────\r\n   15. ENTERPRISE TOAST & NOTIFICATION SYSTEM`;

const endM = content.includes(endMarkerCRLF) ? endMarkerCRLF : endMarker;

const startIndex = content.indexOf(marker);
const endIndex = content.indexOf(endM);

if (startIndex === -1 || endIndex === -1) {
  console.error('Could not find print stylesheet markers:', { startIndex, endIndex });
  process.exit(1);
}

const newPrintSection = `${marker}
@page {
  size: A4 portrait;
  margin: 8mm 10mm 8mm 10mm;
}

@media print {
  /* 1. Global Reset & Canvas Purification (Universal Dark Mode Neutralization) */
  html, body, body.dark-theme, [data-theme="dark"] {
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    color: #000000 !important;
    margin: 0 !important;
    padding: 0 !important;
    font-size: 11pt !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  body.dark-theme *, [data-theme="dark"] * {
    background-color: transparent !important;
    color: #000000 !important;
    box-shadow: none !important;
    text-shadow: none !important;
  }

  /* 2. Absolute Removal of ALL Interactive UI Chrome, Buttons, Headers & Modal Footers */
  app-sidebar,
  app-header,
  .sidebar,
  .navbar,
  .no-print,
  .btn,
  button,
  .modal-close-btn,
  .btn-close-modal,
  .btn-action-icon,
  .btn-dossier-close,
  .btn-close-form,
  .btn-drawer-close,
  .modal-close,
  .close,
  .drawer-close-btn,
  .invoice-modal-header,
  .invoice-modal-footer,
  .grn-voucher-footer,
  .dossier-header-actions,
  .dossier-footer-bar,
  .waybill-modal-header,
  .waybill-modal-footer,
  .waybill-header-bar,
  .voucher-modal-header,
  .voucher-modal-footer,
  .btn-voucher-close,
  .voucher-footer,
  .voucher-top-bar,
  .dossier-top-bar,
  .modal-header-toolbar,
  .modal-footer-toolbar,
  .salary-slip-modal-header,
  .salary-slip-modal-footer,
  .production-modal-header,
  .production-modal-footer,
  .sales-dossier-footer,
  .sales-dossier-header,
  .header-modal-actions,
  .footer-actions,
  .table-unified-toolbar,
  .table-toolbar-container,
  .inv-toolbar,
  .table-toolbar-top,
  .row-actions-group,
  .row-actions,
  .th-actions,
  .td-actions,
  .cell-actions,
  .col-actions,
  .erp-table-footer,
  .table-pagination,
  .swal2-container,
  .toast,
  .density-group,
  .density-switch-group,
  .export-dropdown-wrapper,
  .col-manager-dropdown-wrapper,
  .column-visibility-dropdown,
  [class*="-kpi-grid"],
  [class*="-subnav-strip"],
  [class*="-subnav-bar"],
  [class*="-page-header"],
  .breadcrumb-trail,
  [class*="-breadcrumb-trail"],
  .filter-popover-wrapper,
  .pdf-offscreen-sheet,
  .drawer-backdrop,
  .slide-in-drawer,
  .billing-workbench-left,
  .canvas-action-toolbar,
  .print-hidden-on-modal {
    display: none !important;
    visibility: hidden !important;
    opacity: 0 !important;
    height: 0 !important;
    width: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: hidden !important;
  }

  /* 2b. Complete Suppression of Background Tables, KPI Cards & Chrome when ANY Modal is Open */
  body:has(.invoice-modal-overlay) .invoices-enterprise-container,
  body:has(.invoice-modal-overlay) .app-container > *:not(.invoice-modal-overlay),
  body:has(.invoice-modal-overlay) .main-content > *:not(.invoice-modal-overlay),
  body:has(.invoice-modal-overlay) .table-container,
  body:has(.invoice-modal-overlay) table,
  body:has(.invoice-modal-card) .invoices-enterprise-container,
  body:has(.invoice-modal-card) .table-container,
  body:has(.invoice-modal-card) table,

  body:has(.dossier-modal-backdrop) .table-container,
  body:has(.dossier-modal-backdrop) table,
  body:has(.dossier-modal-backdrop) [class*="-table-card"],
  body:has(.dossier-modal-backdrop) [class*="-enterprise-container"] > *:not(.dossier-modal-backdrop):not(.dossier-modal-container):not(.dossier-voucher-dialog),
  body:has(.dossier-voucher-dialog) .table-container,
  body:has(.dossier-voucher-dialog) table,
  body:has(.dossier-voucher-dialog) [class*="-table-card"],
  body:has(.dossier-voucher-dialog) [class*="-enterprise-container"] > *:not(.dossier-modal-backdrop):not(.dossier-modal-container):not(.dossier-voucher-dialog),
  body:has(.dossier-modal-container) .table-container,
  body:has(.dossier-modal-container) table,
  body:has(.dossier-modal-container) [class*="-table-card"],
  body:has(.dossier-modal-container) [class*="-enterprise-container"] > *:not(.dossier-modal-backdrop):not(.dossier-modal-container):not(.dossier-voucher-dialog),

  body:has(.grn-voucher-backdrop) .table-container,
  body:has(.grn-voucher-backdrop) table,
  body:has(.grn-voucher-backdrop) [class*="-table-card"],
  body:has(.grn-voucher-backdrop) .raw-materials-enterprise-container > *:not(.grn-voucher-backdrop):not(.grn-voucher-dialog),
  body:has(.grn-voucher-dialog) .table-container,
  body:has(.grn-voucher-dialog) table,
  body:has(.grn-voucher-dialog) [class*="-table-card"],
  body:has(.grn-voucher-dialog) .raw-materials-enterprise-container > *:not(.grn-voucher-backdrop):not(.grn-voucher-dialog),

  body:has(.waybill-modal-backdrop) .table-container,
  body:has(.waybill-modal-backdrop) table,
  body:has(.waybill-modal-backdrop) [class*="-table-card"],
  body:has(.waybill-modal-backdrop) .transports-enterprise-container > *:not(.waybill-modal-backdrop):not(.waybill-modal-dialog),
  body:has(.waybill-modal-dialog) .table-container,
  body:has(.waybill-modal-dialog) table,
  body:has(.waybill-modal-dialog) [class*="-table-card"],
  body:has(.waybill-modal-dialog) .transports-enterprise-container > *:not(.waybill-modal-backdrop):not(.waybill-modal-dialog),

  body:has(.voucher-modal-backdrop) .table-container,
  body:has(.voucher-modal-backdrop) table,
  body:has(.voucher-modal-backdrop) [class*="-table-card"],
  body:has(.voucher-modal-backdrop) .bank-enterprise-container > *:not(.voucher-modal-backdrop):not(.voucher-modal-container),
  body:has(.voucher-modal-container) .table-container,
  body:has(.voucher-modal-container) table,
  body:has(.voucher-modal-container) [class*="-table-card"],
  body:has(.voucher-modal-container) .bank-enterprise-container > *:not(.voucher-modal-backdrop):not(.voucher-modal-container),

  body:has(.payments-modal-overlay) .table-container,
  body:has(.payments-modal-overlay) table,
  body:has(.payments-modal-overlay) [class*="-table-card"],
  body:has(.payments-modal-overlay) .payments-enterprise-container > *:not(.payments-modal-overlay):not(.payments-modal-dialog),
  body:has(.payments-modal-dialog) .table-container,
  body:has(.payments-modal-dialog) table,
  body:has(.payments-modal-dialog) [class*="-table-card"],
  body:has(.payments-modal-dialog) .payments-enterprise-container > *:not(.payments-modal-overlay):not(.payments-modal-dialog),

  body:has(.voucher-modal-overlay) .table-container,
  body:has(.voucher-modal-overlay) table,
  body:has(.voucher-modal-overlay) [class*="-table-card"],
  body:has(.voucher-modal-overlay) .expenses-enterprise-container > *:not(.voucher-modal-overlay):not(.voucher-modal-dialog),
  body:has(.voucher-modal-dialog) .table-container,
  body:has(.voucher-modal-dialog) table,
  body:has(.voucher-modal-dialog) [class*="-table-card"],
  body:has(.voucher-modal-dialog) .expenses-enterprise-container > *:not(.voucher-modal-overlay):not(.voucher-modal-dialog),

  body:has(.modal-backdrop-custom) .table-container,
  body:has(.modal-backdrop-custom) table,
  body:has(.modal-backdrop-custom) [class*="-table-card"],
  body:has(.modal-backdrop-custom) .salaries-enterprise-container > *:not(.modal-backdrop-custom):not(.modal-dialog-voucher),
  body:has(.modal-dialog-voucher) .table-container,
  body:has(.modal-dialog-voucher) table,
  body:has(.modal-dialog-voucher) [class*="-table-card"],
  body:has(.modal-dialog-voucher) .salaries-enterprise-container > *:not(.modal-backdrop-custom):not(.modal-dialog-voucher),

  body:has(.dispatch-dossier-overlay) .table-container,
  body:has(.dispatch-dossier-overlay) table,
  body:has(.dispatch-dossier-overlay) [class*="-table-card"],
  body:has(.dispatch-dossier-overlay) .dispatch-enterprise-container > *:not(.dispatch-dossier-overlay):not(.dispatch-dossier-dialog),
  body:has(.dispatch-dossier-dialog) .table-container,
  body:has(.dispatch-dossier-dialog) table,
  body:has(.dispatch-dossier-dialog) [class*="-table-card"],
  body:has(.dispatch-dossier-dialog) .dispatch-enterprise-container > *:not(.dispatch-dossier-overlay):not(.dispatch-dossier-dialog),

  body:has(.sales-dossier-overlay) .table-container,
  body:has(.sales-dossier-overlay) table,
  body:has(.sales-dossier-overlay) [class*="-table-card"],
  body:has(.sales-dossier-overlay) .sales-screen-wrapper > *:not(.sales-dossier-overlay):not(.sales-dossier-dialog),
  body:has(.sales-dossier-dialog) .table-container,
  body:has(.sales-dossier-dialog) table,
  body:has(.sales-dossier-dialog) [class*="-table-card"],
  body:has(.sales-dossier-dialog) .sales-screen-wrapper > *:not(.sales-dossier-overlay):not(.sales-dossier-dialog),
  body:has(.sales-modal-backdrop) .table-container,
  body:has(.sales-modal-backdrop) table,
  body:has(.sales-modal-backdrop) .sales-screen-wrapper > *:not(.sales-modal-backdrop):not(.sales-dossier-modal),
  body:has(.sales-dossier-modal) .table-container,
  body:has(.sales-dossier-modal) table,
  body:has(.sales-dossier-modal) .sales-screen-wrapper > *:not(.sales-modal-backdrop):not(.sales-dossier-modal),

  body:has([class*="-dialog"]) .table-container,
  body:has([class*="-dialog"]) .table-responsive,
  body:has([class*="-dialog"]) .table-responsive-viewport,
  body:has([class*="-dialog"]) .erp-table-scroll,
  body:has([class*="-dialog"]) .enterprise-table-container,
  body:has([class*="-dialog"]) .enterprise-card,
  body:has([class*="-dialog"]) .data-card,
  body:has([class*="-dialog"]) [class*="-table-card"],
  body:has([class*="-dialog"]) [class*="-kpi-grid"],
  body:has([class*="-dialog"]) [class*="-page-header"],
  body:has([class*="-dialog"]) [class*="-subnav-bar"],
  body:has([class*="-dialog"]) .breadcrumb-trail,

  body:has([class*="-modal-card"]) .table-container,
  body:has([class*="-modal-card"]) .table-responsive,
  body:has([class*="-modal-card"]) .enterprise-table-container,
  body:has([class*="-modal-card"]) .enterprise-card,
  body:has([class*="-modal-card"]) .data-card,
  body:has([class*="-modal-card"]) [class*="-table-card"],
  body:has([class*="-modal-card"]) [class*="-kpi-grid"],
  body:has([class*="-modal-card"]) [class*="-page-header"],
  body:has([class*="-modal-card"]) [class*="-subnav-bar"],
  body:has([class*="-modal-card"]) .breadcrumb-trail,

  body:has([class*="-modal-container"]) .table-container,
  body:has([class*="-modal-container"]) .table-responsive,
  body:has([class*="-modal-container"]) .enterprise-table-container,
  body:has([class*="-modal-container"]) .enterprise-card,
  body:has([class*="-modal-container"]) .data-card,
  body:has([class*="-modal-container"]) [class*="-table-card"],
  body:has([class*="-modal-container"]) [class*="-kpi-grid"],
  body:has([class*="-modal-container"]) [class*="-page-header"],
  body:has([class*="-modal-container"]) [class*="-subnav-bar"],
  body:has([class*="-modal-container"]) .breadcrumb-trail {
    display: none !important;
    visibility: hidden !important;
    height: 0 !important;
    width: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: hidden !important;
  }

  /* 3. Strip ALL Modal Overlays, Floating Popups, & Backdrop Shadows */
  .invoice-modal-overlay,
  .modal-backdrop,
  .modal,
  .voucher-modal-overlay,
  .voucher-modal-backdrop,
  .dispatch-dossier-overlay,
  .receipt-voucher-backdrop,
  .payments-modal-overlay,
  .modal-backdrop-custom,
  .sales-dossier-overlay,
  .sales-modal-backdrop,
  .dossier-modal-backdrop,
  .waybill-modal-backdrop,
  .salary-slip-modal-backdrop,
  .grn-voucher-backdrop {
    position: static !important;
    top: auto !important;
    left: auto !important;
    right: auto !important;
    bottom: auto !important;
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    background: transparent !important;
    background-color: transparent !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    overflow: visible !important;
    display: block !important;
  }

  .app-container,
  .main-content,
  .content-body,
  .invoices-container,
  .invoices-enterprise-container,
  .vendors-enterprise-container,
  .raw-materials-enterprise-container,
  .dispatch-enterprise-container,
  .transports-enterprise-container,
  .payments-enterprise-container,
  .salaries-enterprise-container,
  .party-enterprise-container,
  .bank-enterprise-container,
  .expenses-enterprise-container,
  .production-enterprise-container,
  .sales-screen-wrapper,
  .billinghub-enterprise-container,
  .enterprise-card,
  .glass-panel {
    position: static !important;
    inset: auto !important;
    display: block !important;
    background: transparent !important;
    background-color: #ffffff !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    max-width: 100% !important;
    transform: none !important;
    overflow: visible !important;
  }

  /* Table container is only visible during ledger print (when NO modal is open) */
  body:not(:has([class*="-dialog"])):not(:has([class*="-modal-card"])):not(:has([class*="-modal-container"])):not(:has(.invoice-modal-overlay)):not(:has(.waybill-modal-backdrop)):not(:has(.grn-voucher-backdrop)):not(:has(.dossier-modal-backdrop)):not(:has(.voucher-modal-backdrop)):not(:has(.payments-modal-overlay)):not(:has(.modal-backdrop-custom)):not(:has(.dispatch-dossier-overlay)):not(:has(.sales-dossier-overlay)) .table-container:not(.print-hidden-on-modal) {
    position: static !important;
    inset: auto !important;
    display: block !important;
    background: transparent !important;
    background-color: #ffffff !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
    height: auto !important;
    overflow: visible !important;
  }

  /* 4. Transform Modal Cards / Dialogs into Clean Flat A4 Sheets */
  body:not(.sidebar-closed) .invoice-modal-card,
  body .invoice-modal-card,
  body .party-modal-dialog,
  body .dossier-modal-container,
  body .waybill-modal-dialog,
  body .dossier-voucher-dialog,
  body .grn-voucher-dialog,
  body .production-modal-dialog,
  body .salary-slip-modal-dialog,
  body .dispatch-dossier-dialog,
  body .voucher-modal-dialog,
  body:not(.sidebar-closed) .modal-content,
  body:not(.sidebar-closed) .modal-dialog,
  body:not(.sidebar-closed) [class*="-modal-card"],
  body:not(.sidebar-closed) [class*="-dossier-dialog"],
  body:not(.sidebar-closed) [class*="-modal-dialog"],
  body:not(.sidebar-closed) [class*="-modal-container"],
  body:not(.sidebar-closed) [class*="-voucher-dialog"],
  .invoice-modal-card,
  .dispatch-dossier-dialog,
  .party-modal-dialog,
  .dossier-modal-container,
  .waybill-modal-dialog,
  .dossier-voucher-dialog,
  .grn-voucher-dialog,
  .production-modal-dialog,
  .salary-slip-modal-dialog,
  .voucher-modal-dialog,
  .voucher-modal-container,
  .receipt-voucher-dialog,
  .modal-dialog-voucher,
  .payments-modal-dialog,
  .sales-dossier-dialog,
  .sales-dossier-modal,
  .document-sheet,
  .modal-content,
  .modal-dialog {
    position: static !important;
    transform: none !important;
    -webkit-transform: none !important;
    left: auto !important;
    top: auto !important;
    right: auto !important;
    bottom: auto !important;
    inset: auto !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    height: auto !important;
    max-height: none !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    overflow: visible !important;
  }

  /* 5. Document Content Formatting (Single-Page A4 Precision) */
  .invoice-bill-content,
  .direct-print-invoice-sheet,
  .dispatch-printable-sheet,
  .voucher-printable-sheet,
  .voucher-sheet-body,
  .voucher-slip-container,
  .sales-printable-sheet,
  .printable-document-sheet,
  .dossier-body-content,
  .dossier-scroll-viewport,
  .printable-dossier-sheet,
  .waybill-slip-content,
  .grn-voucher-body,
  .voucher-body,
  .salary-slip-printable-sheet,
  .document-sheet,
  #printableInvoiceSheet,
  #printableDispatchSheet,
  #printableWaybillSheet,
  #printableVendorDossier,
  #printableDossierSheet,
  #printableGrnSheet,
  #printableProductionSheet,
  #printablePaymentVoucher,
  #printableExpenseVoucher,
  #printableSalarySlip,
  #printable-document-sheet {
    display: block !important;
    position: static !important;
    width: 100% !important;
    max-width: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
    background: #ffffff !important;
    color: #000000 !important;
    overflow: visible !important;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
  }

  /* Company Brand Header in Print */
  .invoice-company-header,
  .letterhead-header,
  .voucher-letterhead,
  .slip-header,
  .dossier-header-bar,
  .grn-voucher-header,
  .voucher-header {
    display: flex !important;
    justify-content: space-between !important;
    align-items: flex-start !important;
    margin-bottom: 6px !important;
    padding-bottom: 6px !important;
    border-bottom: 2px solid #064E3B !important;
    page-break-inside: avoid !important;
  }

  .company-brand-group,
  .letterhead-brand,
  .brand-brand-group,
  .company-brand,
  .dossier-title-group,
  .grn-title-group,
  .voucher-title-wrap {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
  }

  .company-logo,
  .letterhead-logo,
  .voucher-company-logo {
    height: 40px !important;
    width: auto !important;
    max-height: 40px !important;
    object-fit: contain !important;
    display: block !important;
  }

  .company-name,
  .dossier-title-main,
  .voucher-title {
    font-size: 14pt !important;
    font-weight: 800 !important;
    color: #064E3B !important;
    letter-spacing: -0.01em !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  .company-tagline,
  .company-address,
  .dossier-subtitle {
    font-size: 8.5pt !important;
    color: #475569 !important;
    margin: 1px 0 !important;
  }

  /* 6. Document Tables (Invoice Items, Voucher Breakdowns, Dossier Data) */
  .invoice-items-table,
  .slip-breakdown-table,
  .dossier-items-table,
  .voucher-table,
  .grn-details-table {
    width: 100% !important;
    border-collapse: collapse !important;
    margin: 8px 0 !important;
    page-break-inside: avoid !important;
  }

  .invoice-items-table th,
  .slip-breakdown-table th,
  .dossier-items-table th,
  .voucher-table th,
  .grn-details-table th {
    background-color: #064E3B !important;
    color: #ffffff !important;
    font-size: 8.5pt !important;
    font-weight: 700 !important;
    text-transform: uppercase !important;
    padding: 4px 6px !important;
    border: 1px solid #064E3B !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .invoice-items-table td,
  .slip-breakdown-table td,
  .dossier-items-table td,
  .voucher-table td,
  .grn-details-table td {
    padding: 4px 6px !important;
    font-size: 8.5pt !important;
    border: 1px solid #cbd5e1 !important;
    color: #0f172a !important;
    background: transparent !important;
  }

  /* 7. Summary Totals & Balance Due Box */
  .invoice-summary-container,
  .voucher-summary-container,
  .slip-totals-container {
    display: flex !important;
    justify-content: flex-end !important;
    margin-top: 6px !important;
    page-break-inside: avoid !important;
  }

  .invoice-summary-box,
  .voucher-summary-box,
  .slip-summary-box {
    width: 280px !important;
    border: 1px solid #cbd5e1 !important;
    border-radius: 4px !important;
    padding: 6px !important;
    background: #f8fafc !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .summary-line {
    display: flex !important;
    justify-content: space-between !important;
    padding: 2px 0 !important;
    font-size: 8.5pt !important;
    color: #334155 !important;
  }

  .grand-total-line {
    border-top: 2px solid #064E3B !important;
    margin-top: 4px !important;
    padding-top: 4px !important;
    font-weight: 800 !important;
    font-size: 9.5pt !important;
    color: #064E3B !important;
  }

  /* 8. Statutory Sign-off & Legal Declaration */
  .invoice-legal-note,
  .dossier-signoff-block,
  .slip-signoff-grid,
  .voucher-signatures-grid,
  .grn-signoff-grid {
    margin-top: 10px !important;
    page-break-inside: avoid !important;
  }

  .signoff-line {
    border-top: 1px solid #000000 !important;
    margin-top: 30px !important;
    margin-bottom: 4px !important;
  }

  .signoff-title {
    font-size: 8pt !important;
    font-weight: 600 !important;
    color: #0f172a !important;
    text-transform: uppercase !important;
  }
}
\n\n`;

content = content.substring(0, startIndex) + newPrintSection + content.substring(endIndex);
fs.writeFileSync(stylesPath, content, 'utf8');
console.log('Successfully updated Section 14 in styles.scss');
