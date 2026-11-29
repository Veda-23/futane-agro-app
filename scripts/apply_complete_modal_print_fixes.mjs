import fs from 'fs';
import path from 'path';

// 1. Patch frontend/src/app/app.component.html
const appHtmlPath = 'frontend/src/app/app.component.html';
let appHtml = fs.readFileSync(appHtmlPath, 'utf8');

appHtml = appHtml.replace(
  `    <!-- Sticky Header Bar -->\n    <div style="display:flex; justify-content:space-between; align-items:center;\n                padding:16px 24px; border-bottom:1px solid var(--border-color);\n                background:var(--bg-canvas); flex-shrink:0;">`,
  `    <!-- Sticky Header Bar -->\n    <div class="invoice-modal-header no-print" style="display:flex; justify-content:space-between; align-items:center;\n                padding:16px 24px; border-bottom:1px solid var(--border-color);\n                background:var(--bg-canvas); flex-shrink:0;">`
);
// Also handle CRLF
appHtml = appHtml.replace(
  `    <!-- Sticky Header Bar -->\r\n    <div style="display:flex; justify-content:space-between; align-items:center;\r\n                padding:16px 24px; border-bottom:1px solid var(--border-color);\r\n                background:var(--bg-canvas); flex-shrink:0;">`,
  `    <!-- Sticky Header Bar -->\r\n    <div class="invoice-modal-header no-print" style="display:flex; justify-content:space-between; align-items:center;\r\n                padding:16px 24px; border-bottom:1px solid var(--border-color);\r\n                background:var(--bg-canvas); flex-shrink:0;">`
);

appHtml = appHtml.replace(
  `      <button (click)="closeInvoiceModal()"\n              style="width:30px; height:30px; border-radius:50%;`,
  `      <button class="modal-close-btn btn-close-modal no-print" (click)="closeInvoiceModal()"\n              style="width:30px; height:30px; border-radius:50%;`
);
appHtml = appHtml.replace(
  `      <button (click)="closeInvoiceModal()"\r\n              style="width:30px; height:30px; border-radius:50%;`,
  `      <button class="modal-close-btn btn-close-modal no-print" (click)="closeInvoiceModal()"\r\n              style="width:30px; height:30px; border-radius:50%;`
);

appHtml = appHtml.replace(
  `    <!-- Sticky Footer -->\n    <div style="display:flex; justify-content:flex-end; gap:10px; padding:14px 24px;\n                border-top:1px solid var(--border-color); background:var(--bg-canvas); flex-shrink:0;">`,
  `    <!-- Sticky Footer -->\n    <div class="invoice-modal-footer no-print" style="display:flex; justify-content:flex-end; gap:10px; padding:14px 24px;\n                border-top:1px solid var(--border-color); background:var(--bg-canvas); flex-shrink:0;">`
);
appHtml = appHtml.replace(
  `    <!-- Sticky Footer -->\r\n    <div style="display:flex; justify-content:flex-end; gap:10px; padding:14px 24px;\r\n                border-top:1px solid var(--border-color); background:var(--bg-canvas); flex-shrink:0;">`,
  `    <!-- Sticky Footer -->\r\n    <div class="invoice-modal-footer no-print" style="display:flex; justify-content:flex-end; gap:10px; padding:14px 24px;\r\n                border-top:1px solid var(--border-color); background:var(--bg-canvas); flex-shrink:0;">`
);

fs.writeFileSync(appHtmlPath, appHtml, 'utf8');
console.log('Patched app.component.html');

// 2. Patch raw-materials.component.html
const rmHtmlPath = 'frontend/src/app/components/features/raw-materials/raw-materials.component.html';
let rmHtml = fs.readFileSync(rmHtmlPath, 'utf8');

rmHtml = rmHtml.replace(
  `<button type="button" class="drawer-close-btn" (click)="closeInspectionModal()" aria-label="Close dialog" title="Close (Esc)">`,
  `<button type="button" class="drawer-close-btn no-print" (click)="closeInspectionModal()" aria-label="Close dialog" title="Close (Esc)">`
);
rmHtml = rmHtml.replace(
  `<div class="grn-voucher-footer">`,
  `<div class="grn-voucher-footer no-print">`
);

fs.writeFileSync(rmHtmlPath, rmHtml, 'utf8');
console.log('Patched raw-materials.component.html');

// 3. Patch sales.component.html
const salesHtmlPath = 'frontend/src/app/components/features/sales/sales.component.html';
let salesHtml = fs.readFileSync(salesHtmlPath, 'utf8');

salesHtml = salesHtml.replace(
  `<section class="sales-table-card" *ngIf="subTab !== 'web_orders'">`,
  `<section class="sales-table-card" [class.print-hidden-on-modal]="showSalesDossierModal || showWebOrderDossier" *ngIf="subTab !== 'web_orders'">`
);
salesHtml = salesHtml.replace(
  `class="table-responsive-viewport" \n      [ngClass]="'density-' + tableDensity">`,
  `class="table-container table-responsive-viewport" \n      [class.print-hidden-on-modal]="showSalesDossierModal || showWebOrderDossier"\n      [ngClass]="'density-' + tableDensity">`
);
salesHtml = salesHtml.replace(
  `class="table-responsive-viewport" \r\n      [ngClass]="'density-' + tableDensity">`,
  `class="table-container table-responsive-viewport" \r\n      [class.print-hidden-on-modal]="showSalesDossierModal || showWebOrderDossier"\r\n      [ngClass]="'density-' + tableDensity">`
);
salesHtml = salesHtml.replace(
  `<section class="sales-table-card" *ngIf="subTab === 'web_orders'">`,
  `<section class="sales-table-card" [class.print-hidden-on-modal]="showSalesDossierModal || showWebOrderDossier" *ngIf="subTab === 'web_orders'">`
);

fs.writeFileSync(salesHtmlPath, salesHtml, 'utf8');
console.log('Patched sales.component.html');

// 4. Patch vendors.component.css
const vendorsCssPath = 'frontend/src/app/components/features/vendors/vendors.component.css';
let vendorsCss = fs.readFileSync(vendorsCssPath, 'utf8');

vendorsCss = vendorsCss.replace(
  `  .dossier-header-bar,\n  .dossier-header-actions,`,
  `  .dossier-header-actions,`
);
vendorsCss = vendorsCss.replace(
  `  .dossier-header-bar,\r\n  .dossier-header-actions,`,
  `  .dossier-header-actions,`
);

fs.writeFileSync(vendorsCssPath, vendorsCss, 'utf8');
console.log('Patched vendors.component.css');
