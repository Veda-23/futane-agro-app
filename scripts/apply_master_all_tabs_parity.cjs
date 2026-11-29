const fs = require('fs');
const path = require('path');

console.log('=== STARTING UNIVERSAL MULTI-TAB POP-CARD & PRINT ENGINE ===');

// 1. SOURCE TEMPLATE PATCHES
require('./apply_all_tabs_master_print_and_popcard.cjs');

// 2. MASTER CSS DEFINITION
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
  .sales-outward-backdrop,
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
  body:not(.sidebar-closed) .dossier-voucher-dialog,
  body:not(.sidebar-closed) .invoice-modal-card,
  body:not(.sidebar-closed) .grn-voucher-dialog,
  body:not(.sidebar-closed) .voucher-modal-dialog,
  body:not(.sidebar-closed) .voucher-modal-container,
  body:not(.sidebar-closed) .receipt-voucher-dialog,
  body:not(.sidebar-closed) .modal-dialog-voucher,
  body:not(.sidebar-closed) .salary-slip-modal-dialog,
  body:not(.sidebar-closed) .sales-dossier-modal {
    margin: auto !important;
    left: auto !important;
    right: auto !important;
    transform: none !important;
    -webkit-transform: none !important;
  }

  /* 3. DIALOG CONTAINER BOX STYLING */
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
  .dossier-voucher-dialog,
  .dossier-modal-container {
    background: #ffffff !important;
    border-radius: 16px !important;
    box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25), 0 0 0 1px rgba(15, 23, 42, 0.08) !important;
    width: 900px !important;
    max-width: 95vw !important;
    max-height: 90vh !important;
    display: flex !important;
    flex-direction: column !important;
    overflow: hidden !important;
    position: relative !important;
  }

  /* 4. MASTER MODAL HEADER BAR */
  .dossier-header-bar,
  .dossier-top-bar,
  .waybill-modal-header,
  .invoice-modal-header,
  .grn-voucher-header,
  .salary-slip-modal-header,
  .voucher-modal-header,
  .production-modal-header,
  .party-modal-header,
  .outward-modal-header,
  .voucher-header,
  .modal-header-toolbar,
  .sales-dossier-header {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    padding: 16px 24px !important;
    background: #ffffff !important;
    border-bottom: 1px solid #f1f5f9 !important;
    flex-shrink: 0 !important;
    gap: 16px !important;
  }

  /* 5. EMERALD SQUIRCLE ICON POD (135deg Gradient) */
  .dossier-header-icon,
  .dossier-squircle-icon,
  .dossier-badge-icon,
  .drawer-header-icon,
  .voucher-icon,
  .voucher-icon-badge,
  .waybill-icon,
  .invoice-icon-badge,
  .outward-header-icon {
    width: 44px !important;
    height: 44px !important;
    min-width: 44px !important;
    min-height: 44px !important;
    border-radius: 12px !important;
    background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
    color: #ffffff !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    font-size: 22px !important;
    box-shadow: 0 4px 12px rgba(6, 95, 70, 0.22) !important;
    flex-shrink: 0 !important;
  }

  .dossier-header-icon i,
  .dossier-squircle-icon i,
  .dossier-badge-icon i,
  .drawer-header-icon i,
  .voucher-icon i,
  .voucher-icon-badge i,
  .waybill-icon i,
  .invoice-icon-badge i,
  .outward-header-icon i {
    color: #ffffff !important;
  }

  /* 6. CIRCULAR 36x36px CLOSE BUTTON */
  .drawer-close-btn,
  .btn-close-modal,
  .modal-close-btn,
  .btn-voucher-close,
  .btn-dossier-close,
  button[aria-label="Close"],
  button[title*="Close"] {
    width: 36px !important;
    height: 36px !important;
    min-width: 36px !important;
    min-height: 36px !important;
    border-radius: 50% !important;
    border: 1px solid #e2e8f0 !important;
    background: #f8fafc !important;
    color: #64748b !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    font-size: 15px !important;
    cursor: pointer !important;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
    padding: 0 !important;
    margin: 0 !important;
    flex-shrink: 0 !important;
    outline: none !important;
  }

  .drawer-close-btn:hover,
  .btn-close-modal:hover,
  .modal-close-btn:hover,
  .btn-voucher-close:hover,
  .btn-dossier-close:hover,
  button[aria-label="Close"]:hover,
  button[title*="Close"]:hover {
    background: #fee2e2 !important;
    border-color: #fca5a5 !important;
    color: #ef4444 !important;
    transform: rotate(90deg) scale(1.05) !important;
    box-shadow: 0 2px 8px rgba(239, 68, 68, 0.2) !important;
  }

  /* 7. DOCKED EMERALD PRIMARY ACTION BUTTON */
  .dossier-footer-bar,
  .waybill-modal-footer,
  .invoice-modal-footer,
  .grn-voucher-footer,
  .salary-slip-modal-footer,
  .voucher-modal-footer,
  .production-modal-footer,
  .party-modal-footer,
  .voucher-footer,
  .modal-footer-toolbar {
    display: flex !important;
    align-items: center !important;
    justify-content: flex-end !important;
    padding: 14px 24px !important;
    background: #f8fafc !important;
    border-top: 1px solid #e2e8f0 !important;
    gap: 12px !important;
    flex-shrink: 0 !important;
  }

  .btn-print,
  .btn-print-action,
  .btn-print-challan,
  button[title*="Print"],
  .dossier-footer-bar button.btn-primary,
  .waybill-modal-footer button.btn-primary,
  .invoice-modal-footer button.btn-primary,
  .grn-voucher-footer button.btn-primary,
  .voucher-footer button.btn-primary {
    background: linear-gradient(135deg, #065F46 0%, #047857 100%) !important;
    color: #ffffff !important;
    border: none !important;
    border-radius: 10px !important;
    padding: 10px 20px !important;
    font-size: 13.5px !important;
    font-weight: 600 !important;
    display: inline-flex !important;
    align-items: center !important;
    gap: 8px !important;
    cursor: pointer !important;
    box-shadow: 0 4px 12px rgba(6, 95, 70, 0.25) !important;
    transition: all 0.2s ease !important;
  }

  .btn-print:hover,
  .btn-print-action:hover,
  .btn-print-challan:hover,
  button[title*="Print"]:hover,
  .dossier-footer-bar button.btn-primary:hover,
  .waybill-modal-footer button.btn-primary:hover,
  .invoice-modal-footer button.btn-primary:hover,
  .grn-voucher-footer button.btn-primary:hover,
  .voucher-footer button.btn-primary:hover {
    background: linear-gradient(135deg, #047857 0%, #065F46 100%) !important;
    transform: translateY(-1px) !important;
    box-shadow: 0 6px 16px rgba(6, 95, 70, 0.35) !important;
  }

  /* Hide print letterhead on screen */
  .print-official-letterhead,
  .print-only-divider {
    display: none !important;
  }
}

/* ==========================================================================
   FUTANE AGRO ERP — MASTER UNIFIED ENTERPRISE A4 PRINT ENGINE
   Universal across ALL 24 tabs:
   Eliminates dark grey blocks, grey strips, and enforces clean enterprise letterhead
   ========================================================================== */
@media print {
  @page {
    size: A4 portrait;
    margin: 8mm 10mm 8mm 10mm;
  }

  *, *::before, *::after {
    box-shadow: none !important;
    text-shadow: none !important;
    animation: none !important;
    transition: none !important;
  }

  /* 1. UNIVERSAL PURE WHITE ROOT RESET */
  html,
  body,
  html body,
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
    background-image: none !important;
    color: #000000 !important;
    overflow: visible !important;
    position: static !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  /* 2. UNIVERSAL SUPPRESSION OF ALL WEB CHROME & CONTROLS */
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
  .modal-header-toolbar,
  .modal-footer-toolbar,
  .voucher-header,
  .voucher-footer,
  .sales-dossier-header,
  .receipt-footer,
  .toast,
  .swal2-container,
  .filter-popover-card,
  .filter-popover-panel,
  .col-manager-menu,
  .columns-menu,
  .column-dropdown-menu,
  .export-menu,
  .drawer-backdrop,
  .receipt-voucher-backdrop,
  .sales-outward-backdrop,
  .modal-backdrop:empty,
  .print-hidden-on-modal {
    display: none !important;
    visibility: hidden !important;
    height: 0 !important;
    width: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    border: none !important;
    overflow: hidden !important;
  }

  /* 3. UNIVERSAL OVERLAY FLATTENING — TRANSPARENT & STATIC (ZERO DARK BLOCKS) */
  .dispatch-dossier-overlay,
  .waybill-modal-backdrop,
  .invoice-modal-overlay,
  .grn-voucher-backdrop,
  .sales-dossier-overlay,
  .sales-modal-backdrop,
  .salary-slip-modal-backdrop,
  .voucher-modal-backdrop,
  .voucher-modal-overlay,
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
    max-height: none !important;
    padding: 0 !important;
    margin: 0 !important;
    background: transparent !important;
    background-color: transparent !important;
    background-image: none !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    overflow: visible !important;
  }

  /* 4. UNIVERSAL DIALOG FLATTENING — PURE WHITE FULL SHEET */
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
  .voucher-slip-container,
  .voucher-printable-sheet,
  .sales-printable-sheet,
  .printable-dossier-sheet,
  .dossier-body-content,
  .grn-voucher-body,
  .voucher-body,
  .voucher-sheet-body,
  .invoice-bill-content,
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
    background-image: none !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    overflow: visible !important;
    display: block !important;
    visibility: visible !important;
    opacity: 1 !important;
  }

  /* 5. MASTER PRINTABLE SHEETS — CLEAN UNCONFINED FULL A4 WIDTH */
  .dispatch-printable-sheet,
  .dispatch-print-sheet,
  .waybill-printable-slip,
  .invoice-sheet,
  .grn-printable-voucher,
  .sales-printable-sheet,
  .voucher-printable-sheet,
  .salary-slip-sheet,
  .dossier-printable-sheet,
  .printable-production-sheet,
  .party-dossier-sheet,
  .driver-slip-sheet,
  .vendor-dossier-sheet,
  .machine-spec-sheet {
    display: block !important;
    width: 100% !important;
    max-width: 100% !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    box-shadow: none !important;
    border: none !important;
    padding: 0 !important;
    margin: 0 !important;
  }

  /* 6. CORPORATE LETTERHEAD IN PRINT */
  .print-official-letterhead,
  .letterhead-header,
  .slip-header-block,
  .slip-header,
  .invoice-company-header,
  .voucher-letterhead,
  .dossier-letterhead {
    display: flex !important;
    justify-content: space-between !important;
    align-items: flex-start !important;
    padding-bottom: 12px !important;
    margin-bottom: 16px !important;
    border-bottom: 2px solid #065F46 !important;
    background: transparent !important;
  }

  .letterhead-brand,
  .company-brand-group,
  .company-brand,
  .brand-brand-group {
    display: flex !important;
    align-items: center !important;
    gap: 14px !important;
  }

  .letterhead-logo,
  .company-logo,
  .voucher-company-logo,
  .dossier-company-logo {
    height: 48px !important;
    width: auto !important;
    max-height: 48px !important;
    max-width: 160px !important;
    object-fit: contain !important;
    display: block !important;
  }

  .company-name,
  .company-legal-name {
    font-size: 18px !important;
    font-weight: 800 !important;
    color: #065F46 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.5px !important;
    margin: 0 !important;
    line-height: 1.2 !important;
  }

  .company-sub,
  .company-address,
  .company-tagline {
    font-size: 11px !important;
    color: #334155 !important;
    margin: 3px 0 0 0 !important;
    font-weight: 500 !important;
  }

  .company-tax,
  .company-contact {
    font-size: 9.5px !important;
    color: #64748b !important;
    margin: 2px 0 0 0 !important;
    font-family: monospace !important;
  }

  .letterhead-badge,
  .tax-invoice-tag,
  .slip-doc-badge,
  .challan-badge {
    text-align: right !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: flex-end !important;
  }

  .challan-badge-title,
  .tax-invoice-tag-container,
  .slip-type {
    background: #ecfdf5 !important;
    border: 1px solid #a7f3d0 !important;
    color: #065F46 !important;
    font-size: 12px !important;
    font-weight: 800 !important;
    padding: 4px 10px !important;
    border-radius: 6px !important;
    text-transform: uppercase !important;
    letter-spacing: 0.5px !important;
    display: inline-block !important;
  }

  .challan-badge-rule {
    font-size: 9.5px !important;
    color: #64748b !important;
    margin-top: 3px !important;
  }

  .challan-doc-no,
  .slip-ref {
    font-size: 11.5px !important;
    font-weight: 700 !important;
    color: #0f172a !important;
    margin-top: 2px !important;
    font-family: monospace !important;
  }

  /* 7. TELEMETRY & SECTION CARDS IN PRINT */
  .dossier-info-banner,
  .dossier-meta-grid,
  .slip-details-grid,
  .voucher-grid-info,
  .grn-details-grid,
  .dossier-details-grid {
    display: grid !important;
    border: 1px solid #e2e8f0 !important;
    border-radius: 8px !important;
    background: #ffffff !important;
    margin-bottom: 16px !important;
    box-sizing: border-box !important;
  }

  .dossier-info-banner {
    grid-template-columns: repeat(4, 1fr) !important;
    padding: 10px 14px !important;
  }

  .dossier-details-grid,
  .voucher-grid-info,
  .grn-details-grid,
  .slip-details-grid {
    grid-template-columns: 1fr 1fr !important;
    gap: 12px !important;
    border: none !important;
  }

  .dossier-section-card,
  .v-info-card,
  .grn-card {
    border: 1px solid #e2e8f0 !important;
    border-radius: 8px !important;
    padding: 12px 14px !important;
    background: #ffffff !important;
  }

  .section-title,
  .v-card-title,
  .grn-card-title {
    font-size: 11.5px !important;
    font-weight: 700 !important;
    color: #065F46 !important;
    text-transform: uppercase !important;
    margin-bottom: 8px !important;
    letter-spacing: 0.5px !important;
    border-bottom: 1px solid #f1f5f9 !important;
    padding-bottom: 4px !important;
  }

  .detail-row,
  .v-key-val {
    display: flex !important;
    justify-content: space-between !important;
    padding: 3px 0 !important;
    font-size: 10.5px !important;
    color: #334155 !important;
    border-bottom: 1px dotted #f1f5f9 !important;
  }

  .detail-key,
  .k-label {
    color: #64748b !important;
    font-weight: 500 !important;
  }

  .detail-val,
  .k-val {
    color: #0f172a !important;
    font-weight: 600 !important;
  }

  /* 8. MASTER PRINT TABLES */
  table,
  .dossier-items-table,
  .invoice-items-table,
  .challan-items-table,
  .slip-table {
    width: 100% !important;
    border-collapse: collapse !important;
    margin: 14px 0 !important;
  }

  table thead th,
  .dossier-items-table thead th,
  .invoice-items-table thead th,
  .challan-items-table thead th,
  .slip-table thead th {
    background: #065F46 !important;
    color: #ffffff !important;
    font-size: 10px !important;
    font-weight: 700 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.5px !important;
    padding: 8px 10px !important;
    border: 1px solid #065F46 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  table tbody td,
  .dossier-items-table tbody td,
  .invoice-items-table tbody td,
  .challan-items-table tbody td,
  .slip-table tbody td {
    padding: 8px 10px !important;
    font-size: 10.5px !important;
    color: #0f172a !important;
    border: 1px solid #e2e8f0 !important;
  }

  /* 9. CORPORATE SEAL & SIGNATURE BLOCK */
  .dossier-signoff-row,
  .voucher-signatures-row,
  .grn-signatures-row,
  .dossier-signoff-block,
  .voucher-signoff-grid,
  .slip-signoff-grid,
  .dossier-footer-signatures {
    display: flex !important;
    justify-content: space-between !important;
    align-items: flex-end !important;
    margin-top: 36px !important;
    padding-top: 10px !important;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
    width: 100% !important;
  }

  .signoff-box,
  .sig-box,
  .signoff-column,
  .signature-col {
    text-align: center !important;
    min-width: 180px !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
  }

  .signoff-line,
  .sig-line,
  .sign-line,
  .line {
    width: 160px !important;
    border-top: 1px solid #475569 !important;
    margin-bottom: 6px !important;
  }

  .signoff-label,
  .sig-title,
  .signoff-title,
  .sign-label {
    font-size: 10px !important;
    font-weight: 700 !important;
    color: #334155 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.5px !important;
  }

  .signoff-sub,
  .sig-subtitle,
  .sign-sub {
    font-size: 8.5px !important;
    color: #64748b !important;
  }

  /* Official Circular Corporate Seal */
  .corporate-seal,
  .official-corporate-seal {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 80px !important;
    height: 80px !important;
    border: 2px dashed #065F46 !important;
    border-radius: 50% !important;
    padding: 3px !important;
    background: #ffffff !important;
    margin-bottom: 8px !important;
    box-sizing: border-box !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .seal-inner {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    width: 100% !important;
    height: 100% !important;
    border: 1px solid #065F46 !important;
    border-radius: 50% !important;
    text-align: center !important;
    padding: 2px !important;
  }

  .seal-inner .seal-icon {
    font-size: 12px !important;
    color: #065F46 !important;
    line-height: 1 !important;
  }

  .seal-inner .seal-brand {
    font-size: 7px !important;
    font-weight: 900 !important;
    color: #065F46 !important;
    letter-spacing: 0.6px !important;
    text-transform: uppercase !important;
    line-height: 1.1 !important;
  }

  .seal-inner .seal-dept {
    font-size: 6px !important;
    font-weight: 700 !important;
    color: #047857 !important;
    letter-spacing: 0.4px !important;
    text-transform: uppercase !important;
    line-height: 1 !important;
  }

  .seal-inner .seal-status {
    font-size: 6.5px !important;
    font-weight: 800 !important;
    color: #065F46 !important;
    border-top: 0.5px solid #065F46 !important;
    margin-top: 1px !important;
    padding-top: 1px !important;
    letter-spacing: 0.5px !important;
    line-height: 1 !important;
  }

  /* 10. COMPLIANCE & LEGAL FOOTNOTE */
  .challan-footer-note,
  .dossier-footer-note,
  .invoice-legal-note {
    margin-top: 24px !important;
    font-size: 9px !important;
    color: #64748b !important;
    border-top: 1px solid #e2e8f0 !important;
    padding-top: 8px !important;
    text-align: justify !important;
    display: block !important;
  }
}
</style>
`;

// 3. INJECT INTO INDEX.HTML (SOURCE & DIST)
function injectMasterStyle(filePath) {
  if (fs.existsSync(filePath)) {
    let html = fs.readFileSync(filePath, 'utf8');
    const existingStyleIdx = html.indexOf('<style id="futane-master-popcard-and-print-standards">');
    if (existingStyleIdx !== -1) {
      const endIdx = html.indexOf('</style>', existingStyleIdx) + 8;
      html = html.substring(0, existingStyleIdx) + MASTER_FULL_POP_CARD_PRINT_CSS.trim() + html.substring(endIdx);
    } else {
      html = html.replace('</head>', `${MASTER_FULL_POP_CARD_PRINT_CSS.trim()}\n</head>`);
    }
    fs.writeFileSync(filePath, html, 'utf8');
    console.log(`Injected master styles into ${filePath}`);
  }
}

injectMasterStyle('frontend/src/index.html');
injectMasterStyle('frontend/dist/frontend/browser/index.html');

// 4. INJECT CSS INTO STYLES.SCSS & DIST STYLES
const rawCss = MASTER_FULL_POP_CARD_PRINT_CSS.replace(/<style[^>]*>|<\/style>/g, '').trim();
const scssPath = 'frontend/src/styles.scss';
if (fs.existsSync(scssPath)) {
  let scss = fs.readFileSync(scssPath, 'utf8');
  const marker = '/* FUTANE MASTER POPCARD AND PRINT STANDARDS */';
  if (scss.includes(marker)) {
    const start = scss.indexOf(marker);
    scss = scss.substring(0, start) + `${marker}\n${rawCss}\n`;
  } else {
    scss += `\n\n${marker}\n${rawCss}\n`;
  }
  fs.writeFileSync(scssPath, scss, 'utf8');
  console.log('Appended master styles to frontend/src/styles.scss');
}

const distCssFiles = fs.readdirSync('frontend/dist/frontend/browser').filter(f => f.startsWith('styles-') && f.endsWith('.css'));
for (const sf of distCssFiles) {
  const p = path.join('frontend/dist/frontend/browser', sf);
  let css = fs.readFileSync(p, 'utf8');
  const marker = '/* FUTANE MASTER POPCARD AND PRINT STANDARDS */';
  if (css.includes(marker)) {
    const start = css.indexOf(marker);
    css = css.substring(0, start) + `${marker}\n${rawCss}\n`;
  } else {
    css += `\n\n${marker}\n${rawCss}\n`;
  }
  fs.writeFileSync(p, css, 'utf8');
  console.log(`Appended master styles to ${p}`);
}

// 5. PATCH ALL CHUNKS TO GUARANTEE NO-PRINT ON HEADERS AND CLEAN IDS
const chunkMapping = {
  bank: 'chunk-3KBZU7AB.js',
  payments: 'chunk-4CEERQQL.js',
  party: 'chunk-56HHKO7V.js',
  invoices: 'chunk-56WAUHC7.js',
  production: 'chunk-5JUX6EDD.js',
  sales: 'chunk-725KPHVA.js',
  salaries: 'chunk-DBS52FN7.js',
  vendors: 'chunk-E7O7YK2U.js',
  transports: 'chunk-JRYYNM7F.js',
  expenses: 'chunk-UVL5RVIK.js',
  dispatch: 'chunk-WXZJ4HNF.js',
  'raw-materials': 'chunk-X6DWJV7M.js'
};

for (const [key, chunkName] of Object.entries(chunkMapping)) {
  const chunkPath = path.join('frontend/dist/frontend/browser', chunkName);
  if (fs.existsSync(chunkPath)) {
    let content = fs.readFileSync(chunkPath, 'utf8');
    
    // Replace any occurrences where dossier-header-bar or similar is given display: flex !important unconditionally without print guard
    content = content.replace(/dossier-header-bar\[_ngcontent-%COMP%\]\{display:flex!important/g, 
      'dossier-header-bar[_ngcontent-%COMP%]{display:flex!important;align-items:center!important}@media print{.dossier-header-bar[_ngcontent-%COMP%]{display:none!important}}');
    
    content = content.replace(/dossier-top-bar\[_ngcontent-%COMP%\]\{display:flex!important/g, 
      'dossier-top-bar[_ngcontent-%COMP%]{display:flex!important}@media print{.dossier-top-bar[_ngcontent-%COMP%]{display:none!important}}');

    content = content.replace(/voucher-header\[_ngcontent-%COMP%\]\{display:flex!important/g, 
      'voucher-header[_ngcontent-%COMP%]{display:flex!important}@media print{.voucher-header[_ngcontent-%COMP%]{display:none!important}}');

    // Ensure print-official-letterhead has display: flex !important in print
    if (content.includes('print-official-letterhead')) {
      content = content.replace(/print-official-letterhead\[_ngcontent-%COMP%\]\{display:none!important\}/g,
        'print-official-letterhead[_ngcontent-%COMP%]{display:none!important}@media print{.print-official-letterhead[_ngcontent-%COMP%]{display:flex!important}}');
    }

    fs.writeFileSync(chunkPath, content, 'utf8');
    console.log(`Patched chunk ${chunkName} for ${key}`);
  }
}

console.log('=== MASTER PARITY & PRINT ENGINE APPLIED SUCCESSFULLY ===');
