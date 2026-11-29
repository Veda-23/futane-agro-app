const fs = require('fs');
const path = require('path');

const MASTER_FULL_POP_CARD_PRINT_CSS = `
<style id="futane-master-popcard-and-print-standards">
/* ==========================================================================
   FUTANE AGRO ERP — MASTER UNIFIED POP CARD & PROFESSIONAL A4 PRINT STANDARD
   Universal across ALL 24 tabs:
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
  .dossier-modal-backdrop,
  .dossier-modal-container {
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
  .machine-modal-dialog,
  .dossier-voucher-dialog {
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
  .waybill-squircle-icon,
  .drawer-header-icon,
  .voucher-header-icon,
  .slip-header-icon,
  .invoice-header-icon,
  .grn-badge-icon,
  .dossier-top-title .dossier-squircle-icon,
  .drawer-header-icon.vnd-icon {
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
  .waybill-squircle-icon i,
  .drawer-header-icon i,
  .grn-badge-icon i {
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
  .dossier-top-actions button.btn-close-modal,
  .dossier-header-actions button.drawer-close-btn {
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
  .dossier-top-actions button.btn-close-modal:hover,
  .dossier-header-actions button.drawer-close-btn:hover {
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
  .modal-footer-toolbar,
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
  .modal-footer-toolbar button.btn-primary,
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
  .modal-footer-toolbar button.btn-primary:hover,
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
  .invoice-modal-header .badge,
  .badge-code-pill {
    background: #ecfdf5 !important;
    color: #065F46 !important;
    border: 1px solid #a7f3d0 !important;
    font-weight: 700 !important;
    border-radius: 6px !important;
    padding: 4px 8px !important;
    font-size: 12px !important;
  }

  .print-official-letterhead {
    display: none !important;
  }
}

/* ==========================================================================
   FUTANE AGRO ERP — MASTER UNIFIED ENTERPRISE A4 PRINT ENGINE
   Universal across ALL 24 tabs:
   Guarantees zero dark blocks, zero dark borders, zero grey bars across all pop cards
   ========================================================================== */
@media print {
  @page {
    size: A4 portrait;
    margin: 8mm 10mm 8mm 10mm;
  }

  *, *::before, *::after {
    box-shadow: none !important;
    text-shadow: none !important;
  }

  html,
  body,
  html body:not(.sidebar-closed),
  html body.sidebar-closed,
  .app-container,
  .main-content,
  .content-body,
  [class*="-module-container"],
  [class*="-enterprise-container"] {
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    max-height: none !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    color: #000000 !important;
    overflow: visible !important;
    position: static !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  /* 1. SUPPRESS ALL CHROME, WEB HEADERS, FOOTERS, BUTTONS & BACKGROUND TABS */
  app-sidebar,
  app-header,
  .sidebar,
  .navbar,
  .no-print,
  .no-print-backdrop,
  [class*="-breadcrumb-trail"],
  .breadcrumb-trail,
  [class*="-page-header"],
  [class*="-subnav-bar"],
  [class*="-kpi-grid"],
  .table-unified-toolbar,
  .table-toolbar-container,
  .erp-control-bar,
  .erp-table-responsive,
  .table-container,
  [class*="-table-container"],
  [class*="-table-card"],
  .erp-table-footer,
  .pagination,
  button,
  .btn,
  .btn-close-modal,
  .modal-close-btn,
  .drawer-close-btn,
  .btn-drawer-close,
  .btn-dossier-close,
  .btn-voucher-close,
  .dossier-header-bar,
  .dossier-top-bar,
  .dossier-footer-bar,
  .waybill-modal-header,
  .waybill-modal-footer,
  .invoice-modal-header,
  .invoice-modal-footer,
  .grn-voucher-header,
  .grn-voucher-footer,
  .salary-slip-modal-header,
  .salary-slip-modal-footer,
  .voucher-modal-header,
  .voucher-modal-footer,
  .production-modal-header,
  .production-modal-footer,
  .production-modal-dialog-header,
  .production-modal-dialog-footer,
  .modal-footer-toolbar,
  .receipt-footer,
  .toast,
  .swal2-container,
  .filter-popover-card,
  .col-manager-menu,
  .drawer-backdrop {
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
  .voucher-modal-overlay,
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
  .dossier-modal-backdrop,
  .dossier-modal-container,
  [class*="-overlay"],
  [class*="-backdrop"] {
    position: static !important;
    inset: auto !important;
    top: auto !important;
    left: auto !important;
    right: auto !important;
    bottom: auto !important;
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
  .dispatch-dossier-dialog,
  .waybill-modal-dialog,
  .invoice-modal-card,
  .grn-voucher-dialog,
  .sales-dossier-dialog,
  .sales-dossier-modal,
  .salary-slip-modal-dialog,
  .voucher-modal-dialog,
  .voucher-modal-container,
  .receipt-voucher-dialog,
  .modal-dialog-voucher,
  .production-modal-dialog,
  .party-modal-dialog,
  .driver-modal-dialog,
  .vendor-modal-dialog,
  .machine-modal-dialog,
  .dossier-voucher-dialog,
  .modal-dialog-box,
  .document-sheet,
  [class*="-dialog"],
  [class*="-modal-card"] {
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
    visibility: visible !important;
    opacity: 1 !important;
  }

  /* 4. MASTER PRINTABLE SHEETS — CLEAN UNCONFINED FULL A4 WIDTH */
  .dispatch-printable-sheet,
  #printableDispatchSheet,
  .waybill-slip-content,
  .waybill-printable-sheet,
  .invoice-bill-content,
  .grn-voucher-body,
  .sales-printable-sheet,
  .printable-voucher-sheet,
  .printable-dossier-sheet,
  .salary-slip-printable,
  .salary-slip-paper,
  .production-dossier-sheet,
  .dossier-body-content,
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

  /* 5. CORPORATE LETTERHEAD IN PRINT */
  .print-official-letterhead,
  .letterhead-header,
  .slip-header-block,
  .slip-header,
  .invoice-official-header {
    display: flex !important;
    justify-content: space-between !important;
    align-items: flex-start !important;
    padding-bottom: 12px !important;
    margin-bottom: 14px !important;
    border-bottom: 2px solid #065F46 !important;
    width: 100% !important;
    box-sizing: border-box !important;
    page-break-inside: avoid !important;
  }

  .letterhead-brand,
  .company-brand-group {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
  }

  .letterhead-logo,
  .slip-logo {
    height: 46px !important;
    width: auto !important;
    max-height: 46px !important;
    max-width: 150px !important;
    object-fit: contain !important;
    display: block !important;
  }

  .company-name,
  .company-title {
    font-size: 17px !important;
    font-weight: 800 !important;
    color: #065F46 !important;
    margin: 0 !important;
    letter-spacing: -0.01em !important;
    line-height: 1.2 !important;
  }

  .company-sub,
  .company-division {
    font-size: 11px !important;
    color: #475569 !important;
    margin: 2px 0 !important;
    font-weight: 500 !important;
    line-height: 1.2 !important;
  }

  .company-tax,
  .company-registry {
    font-size: 9.5px !important;
    color: #64748b !important;
    margin: 0 !important;
    line-height: 1.2 !important;
  }

  .letterhead-badge,
  .doc-badge-col {
    text-align: right !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: flex-end !important;
    gap: 2px !important;
  }

  .challan-badge-title,
  .doc-badge-pill {
    font-size: 12.5px !important;
    font-weight: 800 !important;
    color: #065F46 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.04em !important;
    background: #ecfdf5 !important;
    border: 1px solid #a7f3d0 !important;
    padding: 3px 8px !important;
    border-radius: 4px !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .challan-badge-rule,
  .doc-badge-rule {
    font-size: 10px !important;
    color: #64748b !important;
    margin-top: 1px !important;
  }

  .challan-doc-no,
  .doc-badge-id {
    font-size: 11px !important;
    font-weight: 700 !important;
    color: #0f172a !important;
    font-family: monospace !important;
  }

  /* 6. TELEMETRY RIBBONS & METADATA GRIDS */
  .dossier-info-banner,
  .dossier-meta-grid,
  .grn-meta-banner,
  .telemetry-ribbon-grid,
  .slip-info-grid,
  .slip-meta-grid {
    display: grid !important;
    grid-template-columns: repeat(4, 1fr) !important;
    gap: 10px !important;
    background: #f8fafc !important;
    background-color: #f8fafc !important;
    border: 1px solid #e2e8f0 !important;
    border-radius: 8px !important;
    padding: 10px 14px !important;
    margin-bottom: 16px !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    page-break-inside: avoid !important;
  }

  .banner-cell,
  .meta-card,
  .meta-item,
  .meta-field-card {
    display: flex !important;
    flex-direction: column !important;
    gap: 2px !important;
  }

  .banner-label,
  .meta-label,
  .field-lbl {
    font-size: 10px !important;
    font-weight: 700 !important;
    text-transform: uppercase !important;
    color: #64748b !important;
    letter-spacing: 0.04em !important;
  }

  .banner-value,
  .meta-value,
  .field-val {
    font-size: 13px !important;
    font-weight: 700 !important;
    color: #0f172a !important;
  }

  /* 7. 2-COLUMN DETAIL BREAKDOWN GRIDS */
  .dossier-details-grid,
  .grn-details-grid,
  .consignee-info-card,
  .slip-info-columns {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 14px !important;
    margin-bottom: 16px !important;
    page-break-inside: avoid !important;
  }

  .dossier-section-card,
  .grn-card,
  .info-block,
  .slip-info-col {
    background: #ffffff !important;
    border: 1px solid #e2e8f0 !important;
    border-radius: 8px !important;
    padding: 12px 14px !important;
  }

  .section-title,
  .grn-card-title,
  .block-title {
    font-size: 12px !important;
    font-weight: 700 !important;
    color: #065F46 !important;
    text-transform: uppercase !important;
    margin-bottom: 10px !important;
    border-bottom: 1px solid #f1f5f9 !important;
    padding-bottom: 4px !important;
  }

  .detail-row,
  .info-row {
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
    padding: 5px 0 !important;
    border-bottom: 1px solid #f8fafc !important;
    font-size: 11.5px !important;
  }

  .detail-key,
  .detail-label,
  .info-lbl {
    color: #64748b !important;
    font-weight: 600 !important;
  }

  .detail-val,
  .info-val {
    color: #0f172a !important;
    font-weight: 700 !important;
  }

  /* 8. TABLES IN PRINTABLE SHEETS */
  .dossier-items-table,
  .grn-spec-table,
  .slip-breakdown-table,
  .dossier-table,
  .printable-sheet table,
  .document-sheet table {
    display: table !important;
    visibility: visible !important;
    width: 100% !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    color: #000000 !important;
    border-collapse: collapse !important;
    margin-bottom: 16px !important;
    page-break-inside: avoid !important;
  }

  .dossier-items-table th,
  .grn-spec-table th,
  .slip-breakdown-table th,
  .dossier-table th {
    background: #064E3B !important;
    background-color: #064E3B !important;
    color: #ffffff !important;
    font-weight: 700 !important;
    font-size: 11px !important;
    text-transform: uppercase !important;
    letter-spacing: 0.04em !important;
    padding: 8px 12px !important;
    border: 1px solid #064E3B !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .dossier-items-table td,
  .grn-spec-table td,
  .slip-breakdown-table td,
  .dossier-table td {
    padding: 8px 12px !important;
    border: 1px solid #e2e8f0 !important;
    font-size: 12px !important;
    color: #0f172a !important;
  }

  /* 9. 3-COLUMN SIGNOFF BLOCK & OFFICIAL CORPORATE SEAL */
  .dossier-signoff-block,
  .dossier-signoff-row,
  .dossier-footer-signatures,
  .grn-signatures-row,
  .slip-signoff-grid,
  .signoff-grid-row {
    display: flex !important;
    flex-direction: row !important;
    justify-content: space-between !important;
    align-items: flex-end !important;
    margin-top: 32px !important;
    padding-top: 16px !important;
    border-top: 1px dashed #cbd5e1 !important;
    width: 100% !important;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
  }

  .signoff-column,
  .signoff-box,
  .signature-col,
  .sig-box {
    width: 200px !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    text-align: center !important;
  }

  .signoff-line,
  .sign-line,
  .sig-line {
    width: 140px !important;
    height: 1px !important;
    background: #94a3b8 !important;
    margin-bottom: 6px !important;
  }

  .signoff-title,
  .sign-title,
  .sign-label {
    font-size: 11px !important;
    font-weight: 600 !important;
    color: #475569 !important;
    text-align: center !important;
  }

  .official-seal-box {
    position: relative !important;
  }

  .corporate-seal,
  .official-stamp-seal {
    width: 86px !important;
    height: 86px !important;
    border: 2px dashed #065F46 !important;
    border-radius: 50% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    transform: rotate(-3deg) !important;
    background: rgba(6, 95, 70, 0.04) !important;
    margin-bottom: 8px !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .challan-footer-note,
  .dossier-print-legal-notice,
  .slip-footer-note {
    display: flex !important;
    justify-content: space-between !important;
    margin-top: 20px !important;
    padding-top: 10px !important;
    border-top: 1px solid #f1f5f9 !important;
    font-size: 9.5px !important;
    color: #94a3b8 !important;
    width: 100% !important;
    page-break-inside: avoid !important;
  }
}
</style>
`;

function injectMasterStandards(filePath) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('id="futane-master-popcard-and-print-standards"')) {
    content = content.replace(/<style id="futane-master-popcard-and-print-standards">[\s\S]*?<\/style>/, MASTER_FULL_POP_CARD_PRINT_CSS.trim());
  } else {
    content = content.replace('</head>', `${MASTER_FULL_POP_CARD_PRINT_CSS.trim()}\n</head>`);
  }
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Updated Master Pop Card & Print Standards in ${filePath}`);
}

// 1. Inject into source and dist index.html
injectMasterStandards(path.resolve('frontend/src/index.html'));
injectMasterStandards(path.resolve('frontend/dist/frontend/browser/index.html'));

// 2. Patch vendors chunk: chunk-CQADATHI.js
const vendorsChunkPath = path.resolve('frontend/dist/frontend/browser/chunk-CQADATHI.js');
if (fs.existsSync(vendorsChunkPath)) {
  let vContent = fs.readFileSync(vendorsChunkPath, 'utf8');
  // replace vnd-icon purple with emerald
  vContent = vContent.replace(
    /\.drawer-header-icon\.vnd-icon\[_ngcontent-%COMP%\]\{[^}]+\}/g,
    '.drawer-header-icon.vnd-icon[_ngcontent-%COMP%]{background:linear-gradient(135deg,#065f46,#047857)!important;color:#fff!important;border:none!important;box-shadow:0 4px 12px #065f4647!important}'
  );
  // hide dossier-header-bar in print
  vContent = vContent.replace(
    /\.dossier-header-actions\[_ngcontent-%COMP%\]/g,
    '.dossier-header-bar[_ngcontent-%COMP%],.dossier-header-actions[_ngcontent-%COMP%]'
  );
  fs.writeFileSync(vendorsChunkPath, vContent, 'utf8');
  console.log('Patched chunk-CQADATHI.js with emerald icon and print header suppression');
}

// 3. Patch production chunk: chunk-OM6524GM.js
const prodChunkPath = path.resolve('frontend/dist/frontend/browser/chunk-OM6524GM.js');
if (fs.existsSync(prodChunkPath)) {
  let pContent = fs.readFileSync(prodChunkPath, 'utf8');
  pContent = pContent.replace(
    /\.dossier-modal-container\[_ngcontent-%COMP%\]\{position:fixed/g,
    '.dossier-modal-container[_ngcontent-%COMP%]{position:fixed!important;inset:0!important;display:flex!important;align-items:center!important;justify-content:center!important;background:rgba(15,23,42,0.65)!important;'
  );
  fs.writeFileSync(prodChunkPath, pContent, 'utf8');
  console.log('Patched chunk-OM6524GM.js with flex centering container');
}
