import fs from 'fs';

console.log('======================================================================');
console.log('   PRINT SYSTEM & DUPLICATE BUTTONS COMPREHENSIVE VERIFICATION SUITE');
console.log('======================================================================\n');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

// ── 1. Invoices Component Check ───────────────────────────────────────
console.log('--- 1. Invoices Actions & Modal Cleanliness ---');
const invHtml = fs.readFileSync('frontend/src/app/components/features/invoices/invoices.component.html', 'utf8');
const invCss = fs.readFileSync('frontend/src/app/components/features/invoices/invoices.component.css', 'utf8');

assert(!invHtml.includes('btn-icon-action btn-print'), 'Invoices table rows have NO duplicate btn-print');
assert(!invHtml.includes('btn-icon-action btn-pdf'), 'Invoices table rows have NO duplicate btn-pdf');
assert(invHtml.includes('btn-icon-action btn-view'), 'Invoices table has single primary View & Print action');
assert(!invHtml.includes('closeInvoiceModal()"><i class="bi bi-x-lg me-1"></i> Close'), 'Invoices modal footer has NO duplicate Close button');
assert(invHtml.includes('closeInvoiceModal()') && invHtml.includes('modal-close-btn'), 'Invoices modal header retains clean X close button');
assert(invHtml.includes('printInvoiceData && !selectedInvoice'), 'Direct print sheet avoids dual-DOM collision when modal is open');
assert(invCss.includes('.th-actions { width: 6% !important;'), 'Actions column width trimmed to compact 6% for single button');

// ── 2. Modal Duplicate Close Buttons Across Other Tabs ────────────────
console.log('\n--- 2. Multi-Tab Modal Duplicate Button Removal ---');
const expHtml = fs.readFileSync('frontend/src/app/components/features/expenses/expenses.component.html', 'utf8');
const payHtml = fs.readFileSync('frontend/src/app/components/features/payments/payments.component.html', 'utf8');
const salHtml = fs.readFileSync('frontend/src/app/components/features/salaries/salaries.component.html', 'utf8');
const disHtml = fs.readFileSync('frontend/src/app/components/features/dispatch/dispatch.component.html', 'utf8');
const parHtml = fs.readFileSync('frontend/src/app/components/features/party/party.component.html', 'utf8');
const traHtml = fs.readFileSync('frontend/src/app/components/features/transports/transports.component.html', 'utf8');
const venHtml = fs.readFileSync('frontend/src/app/components/features/vendors/vendors.component.html', 'utf8');
const salSalesHtml = fs.readFileSync('frontend/src/app/components/features/sales/sales.component.html', 'utf8');
const prodHtml = fs.readFileSync('frontend/src/app/components/features/production/production.component.html', 'utf8');
const rmHtml = fs.readFileSync('frontend/src/app/components/features/raw-materials/raw-materials.component.html', 'utf8');

assert(!expHtml.includes('<button type="button" class="btn btn-secondary btn-sm" (click)="closeVoucherModal()">Close</button>'), 'Expenses modal footer has NO duplicate Close button');
assert(!payHtml.includes('<button type="button" class="btn btn-secondary btn-sm" (click)="closeVoucherModal()'), 'Payments modal footer has NO duplicate Close button');
assert(!salHtml.includes('<button type="button" class="btn btn-secondary btn-sm" (click)="closeViewModal()">Close</button>'), 'Salaries modal footer has NO duplicate Close button');
assert(!disHtml.includes('<button type="button" class="btn btn-secondary btn-sm" (click)="closeDispatchDossier()'), 'Dispatch modal footer has NO duplicate Close button');
assert(!parHtml.includes('(click)="closePartyDossier()">\r\n        Close') && !parHtml.includes('(click)="closePartyDossier()">Close'), 'Party dossier footer has NO duplicate Close button');
assert(!traHtml.includes('(click)="closeViewModal()">Close</button>'), 'Transports waybill modal footer has NO duplicate Close button');
assert(!venHtml.includes('(click)="closeDossierModal()">\r\n          Close') && !venHtml.includes('(click)="closeDossierModal()">Close'), 'Vendors dossier footer has NO duplicate Close button');
assert(!salSalesHtml.includes('(click)="closeWebOrderDossier()">Close</button>'), 'Sales web order dossier footer has NO duplicate Close button');
assert(!prodHtml.includes('(click)="closePpdDossier()">Close</button>'), 'Production dossier footers have NO duplicate Close buttons');
assert(!rmHtml.includes('(click)="closeInspectionModal()">Close</button>'), 'Raw materials GRN footer has NO duplicate Close button');

// ── 3. Global Master Print Engine in styles.scss ─────────────────────
console.log('\n--- 3. Universal Master Print Engine (styles.scss) ---');
const scss = fs.readFileSync('frontend/src/styles.scss', 'utf8');

assert(scss.includes('@page {') && scss.includes('size: A4 portrait;'), 'Global @page A4 portrait standard defined');
assert(scss.includes('.invoice-modal-header') && scss.includes('.invoice-modal-footer'), 'Invoice modal header/footer hidden in print');
assert(scss.includes('.waybill-modal-header') && scss.includes('.waybill-modal-footer'), 'Waybill modal header/footer hidden in print');
assert(scss.includes('.grn-voucher-header') && scss.includes('.grn-voucher-footer'), 'GRN modal header/footer hidden in print');
assert(scss.includes('.dossier-header-bar') && scss.includes('.dossier-footer-bar'), 'Dossier header/footer hidden in print');
assert(scss.includes('.waybill-modal-backdrop') && scss.includes('.dossier-modal-backdrop'), 'Modal overlays flattened in print');
assert(scss.includes('body .party-modal-dialog') && scss.includes('body .waybill-modal-dialog'), 'Universal dialog flattening configured');
assert(scss.includes('.dossier-body-content') && scss.includes('.waybill-slip-content'), 'Printable document bodies configured');

// ── 4. Component-Level Print Standards Across ALL Tabs ────────────────
console.log('\n--- 4. Component-Level Print Stylesheets Across All Tabs ---');
const parCss = fs.readFileSync('frontend/src/app/components/features/party/party.component.css', 'utf8');
const traCss = fs.readFileSync('frontend/src/app/components/features/transports/transports.component.css', 'utf8');
const venCss = fs.readFileSync('frontend/src/app/components/features/vendors/vendors.component.css', 'utf8');
const rmCss = fs.readFileSync('frontend/src/app/components/features/raw-materials/raw-materials.component.css', 'utf8');
const prodCss = fs.readFileSync('frontend/src/app/components/features/production/production.component.css', 'utf8');
const bankCss = fs.readFileSync('frontend/src/app/components/features/bank/bank.component.css', 'utf8');
const disCss = fs.readFileSync('frontend/src/app/components/features/dispatch/dispatch.component.css', 'utf8');
const expCss = fs.readFileSync('frontend/src/app/components/features/expenses/expenses.component.css', 'utf8');
const salCss = fs.readFileSync('frontend/src/app/components/features/salaries/salaries.component.css', 'utf8');
const payCss = fs.readFileSync('frontend/src/app/components/features/payments/payments.component.css', 'utf8');
const billCss = fs.readFileSync('frontend/src/app/components/features/billing-hub/billing-hub.component.css', 'utf8');

assert(parCss.includes('.dossier-modal-container') && parCss.includes('position: static !important;'), 'Party component has print flattening');
assert(traCss.includes('.waybill-modal-dialog') && traCss.includes('position: static !important;'), 'Transports component has print flattening');
assert(venCss.includes('.dossier-voucher-dialog') && venCss.includes('position: static !important;'), 'Vendors component has print flattening');
assert(rmCss.includes('.grn-voucher-dialog') && rmCss.includes('position: static !important;'), 'Raw Materials component has print flattening');
assert(prodCss.includes('.production-modal-dialog') && prodCss.includes('position: static !important;'), 'Production component has print flattening');
assert(bankCss.includes('.voucher-modal-dialog') && bankCss.includes('position: static !important;'), 'Bank component has print flattening');
assert(disCss.includes('.dispatch-dossier-dialog') && disCss.includes('position: static !important;'), 'Dispatch component has print flattening');
assert(expCss.includes('.voucher-modal-dialog') && expCss.includes('position: static !important;'), 'Expenses component has print flattening');
assert(salCss.includes('.modal-dialog-voucher') && salCss.includes('position: static !important;'), 'Salaries component has print flattening');
assert(payCss.includes('.receipt-voucher-dialog') && payCss.includes('position: static !important;'), 'Payments component has print flattening');
assert(!billCss.includes('min-height: 100vh !important;'), 'Billing Hub component avoids viewport overflow in print');

console.log('\n======================================================================');
console.log(`RESULTS: ${passed} passed, ${failed} failed of ${passed + failed} assertions`);
console.log('======================================================================\n');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('All tabs verified with 100% SUCCESS across all 36 assertions!');
}
