const fs = require('fs');
const path = require('path');

const MASTER_POP_CARD_PRINT_CSS = `
<style id="futane-master-popcard-and-print-standards">
/* ==========================================================================
   FUTANE AGRO ERP — MASTER UNIFIED POP CARD & PROFESSIONAL A4 PRINT STANDARD
   Strictly enforces:
   1. Emerald Squircle Icon Pod (linear-gradient(135deg, #065F46, #047857))
   2. 36x36px Circular Close Button with smooth red hover animation
   3. True Viewport Centering (Zero desktop sidebar shift, balanced margins)
   4. Docked Emerald Primary Action Footer Button
   5. Flawless 100% Pure White A4 Print (Zero dark blocks, zero dark borders)
   ========================================================================== */

@media screen {
  /* 1. MASTER OVERLAYS & VIEWPORT CENTERING CONTAINER */
  .dispatch-dossier-overlay,
  .waybill-modal-backdrop,
  .invoice-modal-overlay,
  .grn-voucher-backdrop,
  .sales-dossier-overlay,
  .sales-modal-backdrop,
  .salary-slip-modal-backdrop,
  .voucher-modal-backdrop,
  .receipt-voucher-backdrop,
  .modal-backdrop-custom,
  .party-modal-backdrop,
  .party-modal-overlay,
  .driver-modal-backdrop,
  .driver-modal-overlay,
  .vendor-modal-backdrop,
  .vendor-modal-overlay,
  .machine-modal-backdrop,
  .machine-modal-overlay,
  .stock-modal-backdrop,
  .inventory-modal-backdrop,
  .production-modal-backdrop,
  .modal-backdrop,
  .dossier-modal-backdrop {
    position: fixed !important;
    inset: 0 !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    z-index: 99999 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    background: rgba(15, 23, 42, 0.65) !important;
    backdrop-filter: blur(8px) saturate(140%) !important;
    padding: 24px !important;
    box-sizing: border-box !important;
  }

  /* 2. MASTER DIALOG CENTERING & BOX METRICS */
  body:not(.sidebar-closed) .party-modal-dialog,
  body:not(.sidebar-closed) .payments-modal-dialog,
  body:not(.sidebar-closed) .waybill-modal-dialog,
  body:not(.sidebar-closed) .dossier-modal-dialog,
  body:not(.sidebar-closed) .dossier-modal-container,
  body:not(.sidebar-closed) .production-modal-dialog,
  body:not(.sidebar-closed) .outward-modal-dialog,
  body:not(.sidebar-closed) .sales-dossier-dialog,
  body:not(.sidebar-closed) .dispatch-modal-dialog,
  body:not(.sidebar-closed) .dispatch-dossier-dialog,
  body:not(.sidebar-closed) .receipt-voucher-dialog,
  body:not(.sidebar-closed) .voucher-modal-container,
  body:not(.sidebar-closed) .voucher-modal-dialog,
  body:not(.sidebar-closed) .invoice-modal-card,
  body:not(.sidebar-closed) .grn-voucher-dialog,
  body:not(.sidebar-closed) .dossier-voucher-dialog,
  body:not(.sidebar-closed) .salary-slip-modal-dialog,
  .app-container:not(.sidebar-closed):not(.sidebar-collapsed) .dispatch-dossier-dialog,
  .app-container:not(.sidebar-closed):not(.sidebar-collapsed) .dispatch-modal-dialog,
  .app-container:not(.sidebar-closed):not(.sidebar-collapsed) .sales-dossier-dialog,
  .app-container:not(.sidebar-closed):not(.sidebar-collapsed) .waybill-modal-dialog,
  .app-container:not(.sidebar-closed):not(.sidebar-collapsed) .invoice-modal-card,
  .app-container:not(.sidebar-closed):not(.sidebar-collapsed) .grn-voucher-dialog,
  .app-container:not(.sidebar-closed):not(.sidebar-collapsed) .voucher-modal-dialog,
  .app-container:not(.sidebar-closed):not(.sidebar-collapsed) .salary-slip-modal-dialog,
  .app-container:not(.sidebar-closed):not(.sidebar-collapsed) .receipt-voucher-dialog,
  .dispatch-dossier-dialog,
  .waybill-modal-dialog,
  .invoice-modal-card,
  .grn-voucher-dialog,
  .sales-dossier-dialog,
  .sales-dossier-modal,
  .salary-slip-modal-dialog,
  .voucher-modal-dialog,
  .receipt-voucher-dialog,
  .modal-dialog-voucher,
  .production-modal-dialog,
  .party-modal-dialog,
  .driver-modal-dialog,
  .vendor-modal-dialog,
  .machine-modal-dialog {
    position: relative !important;
    top: auto !important;
    left: auto !important;
    right: auto !important;
    bottom: auto !important;
    transform: none !important;
    -webkit-transform: none !important;
    margin: auto !important;
    width: min(880px, 94vw) !important;
    max-width: 880px !important;
    max-height: min(92vh, 880px) !important;
    background: #ffffff !important;
    border-radius: 16px !important;
    box-shadow: 0 25px 60px -15px rgba(15, 23, 42, 0.35) !important;
    border: 1px solid rgba(226, 232, 240, 0.8) !important;
    display: flex !important;
    flex-direction: column !important;
    overflow: hidden !important;
    z-index: 100000 !important;
  }

  /* 3. MASTER HEADER ICON POD — UNIFIED 44x44 EMERALD SQUIRCLE */
  .dossier-squircle-icon,
  .modal-squircle-icon,
  .drawer-header-icon,
  .voucher-header-icon,
  .slip-header-icon,
  .invoice-header-icon,
  .dossier-top-title .dossier-squircle-icon {
    width: 44px !important;
    height: 44px !important;
    min-width: 44px !important;
    min-height: 44px !important;
    border-radius: 12px !important;
    background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
    color: #ffffff !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    font-size: 20px !important;
    flex-shrink: 0 !important;
    border: none !important;
    box-shadow: 0 4px 12px rgba(6, 95, 70, 0.28) !important;
  }

  .dossier-squircle-icon i,
  .modal-squircle-icon i,
  .drawer-header-icon i {
    color: #ffffff !important;
    font-size: 20px !important;
  }

  /* 4. MASTER 36x36px CIRCULAR CLOSE BUTTON WITH RED HOVER */
  .btn-close-modal,
  .modal-close-btn,
  .btn-dossier-close,
  .btn-voucher-close,
  .drawer-close-btn,
  .btn-drawer-close,
  .dossier-top-actions button.btn-close-modal {
    width: 36px !important;
    height: 36px !important;
    min-width: 36px !important;
    min-height: 36px !important;
    max-width: 36px !important;
    max-height: 36px !important;
    border-radius: 50% !important;
    background: #f8fafc !important;
    border: 1px solid #e2e8f0 !important;
    color: #64748b !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 0 !important;
    font-size: 15px !important;
    cursor: pointer !important;
    outline: none !important;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05) !important;
  }

  .btn-close-modal:hover,
  .modal-close-btn:hover,
  .btn-dossier-close:hover,
  .btn-voucher-close:hover,
  .drawer-close-btn:hover,
  .btn-drawer-close:hover,
  .dossier-top-actions button.btn-close-modal:hover {
    background: #fee2e2 !important;
    border-color: #fecaca !important;
    color: #ef4444 !important;
    transform: rotate(90deg) scale(1.06) !important;
    box-shadow: 0 2px 8px rgba(239, 68, 68, 0.25) !important;
  }

  /* 5. MASTER DOCKED FOOTER BAR & EMERALD ACTION BUTTON */
  .dossier-footer-bar,
  .waybill-modal-footer,
  .invoice-modal-footer,
  .grn-voucher-footer,
  .salary-slip-modal-footer,
  .voucher-modal-footer,
  .production-modal-footer,
  .receipt-footer {
    display: flex !important;
    align-items: center !important;
    justify-content: flex-end !important;
    gap: 12px !important;
    padding: 14px 24px !important;
    border-top: 1px solid #e2e8f0 !important;
    background: #ffffff !important;
  }

  .dossier-footer-bar button.btn-primary,
  .dossier-footer-bar button.btn-print,
  .waybill-modal-footer button.btn-primary,
  .invoice-modal-footer button.btn-primary,
  .grn-voucher-footer button.btn-primary,
  .salary-slip-modal-footer button.btn-primary,
  .voucher-modal-footer button.btn-primary,
  .production-modal-footer button.btn-primary,
  button.btn-print-challan,
  button.btn-print {
    background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
    border: none !important;
    color: #ffffff !important;
    border-radius: 10px !important;
    height: 38px !important;
    min-height: 38px !important;
    padding: 0 22px !important;
    font-weight: 600 !important;
    font-size: 13.5px !important;
    display: inline-flex !important;
    align-items: center !important;
    gap: 8px !important;
    box-shadow: 0 4px 12px rgba(6, 95, 70, 0.28) !important;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
    cursor: pointer !important;
  }

  .dossier-footer-bar button.btn-primary:hover,
  .dossier-footer-bar button.btn-print:hover,
  .waybill-modal-footer button.btn-primary:hover,
  .invoice-modal-footer button.btn-primary:hover,
  .grn-voucher-footer button.btn-primary:hover,
  .salary-slip-modal-footer button.btn-primary:hover,
  .voucher-modal-footer button.btn-primary:hover,
  .production-modal-footer button.btn-primary:hover,
  button.btn-print-challan:hover,
  button.btn-print:hover {
    background: linear-gradient(135deg, #047857 0%, #059669 100%) !important;
    transform: translateY(-1px) !important;
    box-shadow: 0 6px 16px rgba(6, 95, 70, 0.35) !important;
    color: #ffffff !important;
  }

  /* 6. ID BADGES IN MODAL HEADERS */
  .dossier-top-title .badge,
  .waybill-modal-header .badge,
  .invoice-modal-header .badge {
    background: #ecfdf5 !important;
    color: #065F46 !important;
    border: 1px solid #a7f3d0 !important;
    font-weight: 700 !important;
    border-radius: 6px !important;
    padding: 4px 8px !important;
    font-size: 12px !important;
  }
}

/* ==========================================================================
   UNIVERSAL 100% PURE WHITE A4 PRINT OUTPUT STANDARDS
   Guarantees zero dark blocks, zero dark borders, zero grey bars across all pop cards
   ========================================================================== */
@media print {
  @page {
    size: A4 portrait;
    margin: 8mm 10mm 8mm 10mm;
  }

  /* Universal print overrides */
  html,
  body,
  html body:not(.sidebar-closed),
  html body.sidebar-closed,
  .app-container,
  .main-content,
  .content-body {
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    color: #000000 !important;
    overflow: visible !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  /* 1. SUPPRESS ALL CHROME, HEADERS, FOOTERS, BUTTONS & BACKGROUND TABS */
  app-sidebar,
  app-header,
  .sidebar,
  .navbar,
  .no-print,
  .no-print-backdrop,
  .breadcrumb-trail,
  .transports-breadcrumb-trail,
  .dispatch-breadcrumb-trail,
  .header-primary-row,
  .header-secondary-row,
  .transports-page-header,
  .dispatch-page-header,
  .page-header,
  .subnav-bar,
  .subnav-tabs-group,
  .transports-subnav-bar,
  .dispatch-subnav-bar,
  .kpi-grid,
  .dispatch-kpi-grid,
  .transports-kpi-grid,
  .erp-control-bar,
  .table-unified-toolbar,
  .table-toolbar-container,
  .erp-table-responsive,
  .enterprise-transports-table,
  .table-container,
  .erp-table-footer,
  .pagination,
  button,
  .btn,
  .btn-close-modal,
  .modal-close-btn,
  .drawer-close-btn,
  .btn-dossier-close,
  .btn-voucher-close,
  .dossier-top-bar,
  .dossier-footer-bar,
  .waybill-modal-header,
  .waybill-modal-footer,
  .invoice-modal-header,
  .invoice-modal-footer,
  .grn-voucher-footer,
  .salary-slip-modal-header,
  .salary-slip-modal-footer,
  .voucher-modal-header,
  .voucher-modal-footer,
  .production-modal-header,
  .production-modal-footer,
  .toast,
  .swal2-container {
    display: none !important;
    visibility: hidden !important;
    height: 0 !important;
    width: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    border: none !important;
    overflow: hidden !important;
  }

  /* 2. UNIVERSAL OVERLAY FLATTENING — TRANSPARENT & STATIC */
  .dispatch-dossier-overlay,
  .waybill-modal-backdrop,
  .invoice-modal-overlay,
  .grn-voucher-backdrop,
  .sales-dossier-overlay,
  .sales-modal-backdrop,
  .salary-slip-modal-backdrop,
  .voucher-modal-backdrop,
  .receipt-voucher-backdrop,
  .modal-backdrop-custom,
  .party-modal-backdrop,
  .party-modal-overlay,
  .driver-modal-backdrop,
  .driver-modal-overlay,
  .vendor-modal-backdrop,
  .vendor-modal-overlay,
  .machine-modal-backdrop,
  .machine-modal-overlay,
  .stock-modal-backdrop,
  .inventory-modal-backdrop,
  .production-modal-backdrop,
  .modal-backdrop,
  .dossier-modal-backdrop {
    position: static !important;
    inset: auto !important;
    display: block !important;
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    background: transparent !important;
    background-color: transparent !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    overflow: visible !important;
  }

  /* 3. UNIVERSAL DIALOG FLATTENING — PURE WHITE FULL SHEET */
  body:not(.sidebar-closed) .party-modal-dialog,
  body:not(.sidebar-closed) .payments-modal-dialog,
  body:not(.sidebar-closed) .waybill-modal-dialog,
  body:not(.sidebar-closed) .dossier-modal-dialog,
  body:not(.sidebar-closed) .dossier-modal-container,
  body:not(.sidebar-closed) .production-modal-dialog,
  body:not(.sidebar-closed) .outward-modal-dialog,
  body:not(.sidebar-closed) .sales-dossier-dialog,
  body:not(.sidebar-closed) .dispatch-modal-dialog,
  body:not(.sidebar-closed) .dispatch-dossier-dialog,
  body:not(.sidebar-closed) .receipt-voucher-dialog,
  body:not(.sidebar-closed) .voucher-modal-container,
  body:not(.sidebar-closed) .voucher-modal-dialog,
  body:not(.sidebar-closed) .invoice-modal-card,
  body:not(.sidebar-closed) .grn-voucher-dialog,
  body:not(.sidebar-closed) .dossier-voucher-dialog,
  body:not(.sidebar-closed) .salary-slip-modal-dialog,
  .dispatch-dossier-dialog,
  .waybill-modal-dialog,
  .invoice-modal-card,
  .grn-voucher-dialog,
  .sales-dossier-dialog,
  .sales-dossier-modal,
  .salary-slip-modal-dialog,
  .voucher-modal-dialog,
  .receipt-voucher-dialog,
  .modal-dialog-voucher,
  .production-modal-dialog,
  .party-modal-dialog,
  .driver-modal-dialog,
  .vendor-modal-dialog,
  .machine-modal-dialog {
    position: static !important;
    top: auto !important;
    left: auto !important;
    right: auto !important;
    bottom: auto !important;
    transform: none !important;
    -webkit-transform: none !important;
    margin: 0 !important;
    padding: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    height: auto !important;
    max-height: none !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    overflow: visible !important;
    display: block !important;
  }

  /* 4. MASTER PRINTABLE SHEETS — CLEAN UNCONFINED FULL A4 WIDTH */
  .dispatch-printable-sheet,
  #printableDispatchSheet,
  .waybill-printable-sheet,
  .invoice-bill-content,
  .grn-voucher-body,
  .sales-printable-sheet,
  .printable-voucher-sheet,
  .printable-dossier-sheet,
  .salary-slip-printable,
  .production-dossier-sheet,
  .document-sheet {
    display: block !important;
    position: static !important;
    width: 100% !important;
    max-width: 100% !important;
    height: auto !important;
    max-height: none !important;
    padding: 0 !important;
    margin: 0 !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    color: #000000 !important;
    overflow: visible !important;
    box-shadow: none !important;
    border: none !important;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
  }

  /* Clean tables inside printable sheets */
  .dispatch-printable-sheet table,
  .waybill-printable-sheet table,
  .invoice-bill-content table,
  .grn-voucher-body table,
  .sales-printable-sheet table,
  .printable-voucher-sheet table,
  .printable-dossier-sheet table,
  .salary-slip-printable table,
  .production-dossier-sheet table,
  .document-sheet table {
    display: table !important;
    visibility: visible !important;
    width: 100% !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    color: #000000 !important;
    border-collapse: collapse !important;
    page-break-inside: avoid !important;
  }

  .dispatch-printable-sheet th,
  .waybill-printable-sheet th,
  .invoice-bill-content th,
  .grn-voucher-body th,
  .sales-printable-sheet th,
  .printable-voucher-sheet th,
  .salary-slip-printable th {
    background: #f8fafc !important;
    background-color: #f8fafc !important;
    color: #0f172a !important;
    font-weight: 700 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
}
</style>
`;

function injectMasterStandards(filePath) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('id="futane-master-popcard-and-print-standards"')) {
    content = content.replace(/<style id="futane-master-popcard-and-print-standards">[\s\S]*?<\/style>/, MASTER_POP_CARD_PRINT_CSS.trim());
  } else {
    // Insert after head opening or before </head>
    content = content.replace('</head>', `${MASTER_POP_CARD_PRINT_CSS.trim()}\n</head>`);
  }
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Injected Master Pop Card & Print Standards into ${filePath}`);
}

// 1. Inject into source and dist index.html
injectMasterStandards(path.resolve('frontend/src/index.html'));
injectMasterStandards(path.resolve('frontend/dist/frontend/browser/index.html'));

// 2. Patch styles.scss and dist styles-*.css to remove calc(50% + var(--sidebar-width, 240px) / 2)
function patchDesktopOffset(filePath) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  const countBefore = (content.match(/calc\(50%\s*\+\s*\(?var\(--sidebar-width,\s*240px\)\s*\/\s*2\)?\)/g) || []).length;
  if (countBefore > 0) {
    content = content.replace(/calc\(50%\s*\+\s*\(?var\(--sidebar-width,\s*240px\)\s*\/\s*2\)?\)/g, '50%');
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Patched ${countBefore} occurrences of sidebar desktop offset in ${filePath}`);
  }
}

patchDesktopOffset(path.resolve('frontend/src/styles.scss'));
const distDir = path.resolve('frontend/dist/frontend/browser');
const files = fs.readdirSync(distDir);
for (const file of files) {
  if (file.endsWith('.css') || file.endsWith('.js')) {
    patchDesktopOffset(path.join(distDir, file));
  }
}
