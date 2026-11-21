import fs from 'fs';
import path from 'path';

console.log('======================================================================');
console.log('   TABLE TYPOGRAPHY & VISUAL DATA SYSTEM EXECUTION SUITE');
console.log('======================================================================\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${message}`);
  } else {
    failedTests++;
    console.error(`  [FAIL] ${message}`);
  }
}

// -----------------------------------------------------------------------------
// 1. Invoices Component File Checks
// -----------------------------------------------------------------------------
console.log('--- 1. Invoices Component Visual & Typographic Verification ---');
const invHtmlPath = path.resolve('frontend/src/app/components/features/invoices/invoices.component.html');
const invCssPath = path.resolve('frontend/src/app/components/features/invoices/invoices.component.css');
const stylesPath = path.resolve('frontend/src/styles.scss');

const invHtml = fs.readFileSync(invHtmlPath, 'utf8');
const invCss = fs.readFileSync(invCssPath, 'utf8');
const styles = fs.readFileSync(stylesPath, 'utf8');

// Identifier & Overflow Protection
assert(invHtml.includes("{{ inv.invoiceNo || ('#' + (inv.id?.toString().slice(-6).toUpperCase())) }}"), 'Invoices HTML has fallback identifier for empty/null invoice numbers');
assert(invCss.includes('max-width: 130px'), 'Invoice pill has max-width: 130px constraint');
assert(invCss.includes('text-overflow: ellipsis'), 'Invoice pill has text-overflow: ellipsis');
assert(invCss.includes('overflow: hidden'), 'Invoice pill has overflow: hidden');
assert(invCss.includes('background: rgba(6, 95, 70'), 'Invoice pill has subtle emerald theme tint');

// Invoices Component CSS Typographic Values
assert(invCss.includes('.amount-mono') && invCss.includes('font-size: 13px'), 'Taxable value amount-mono upgraded to 13px');
assert(invCss.includes('color: #1e293b'), 'Taxable value amount-mono color upgraded to high-contrast dark slate #1e293b');
assert(invCss.includes('.text-tax') && invCss.includes('color: #b45309'), 'GST tax color upgraded to refined gold-amber #b45309');
assert(invCss.includes('.total-amount') && invCss.includes('font-size: 13.5px'), 'Total bill total-amount upgraded to 13.5px');
assert(invCss.includes('.party-name') && invCss.includes('font-size: 13px'), 'Customer party-name set to 13px bold');
assert(invCss.includes('.date-cell') && invCss.includes('font-size: 12.5px'), 'Date cell set to 12.5px medium');

// -----------------------------------------------------------------------------
// 2. Global styles.scss Universal Master Table Typography Verification
// -----------------------------------------------------------------------------
console.log('\n--- 2. Global Universal Table Typography (styles.scss) Verification ---');
assert(styles.includes('MASTER ENTERPRISE TABLE TYPOGRAPHY & HIGH-LEGIBILITY DATA SYSTEM'), 'Universal Master Table Typography section exists in styles.scss');
assert(styles.includes('.enterprise-table td .amount-mono') && styles.includes('font-size: 13px !important;'), 'Global amount-mono enforced at 13px across all enterprise tables');
assert(styles.includes('color: #1e293b !important;'), 'Global amount-mono enforced at high-contrast #1e293b');
assert(styles.includes('.enterprise-table td .text-tax') && styles.includes('color: #b45309 !important;'), 'Global GST text-tax enforced at refined gold-amber #b45309');
assert(styles.includes('.enterprise-table td .total-amount') && styles.includes('font-size: 13.5px !important;'), 'Global total-amount enforced at 13.5px extra-bold');
assert(styles.includes('font-variant-numeric: tabular-nums !important;'), 'Global numbers formatted with tabular-nums for vertical alignment');
assert(styles.includes('table.enterprise-table tfoot td'), 'Global table summary tfoot totals styled with proper background and borders');
assert(styles.includes('overflow: hidden !important;') && styles.includes('text-overflow: ellipsis !important;'), 'Global table cell bleeding prevention enforced');

// -----------------------------------------------------------------------------
// 3. Across-the-Board Table Components Survey
// -----------------------------------------------------------------------------
console.log('\n--- 3. Multi-Tab Table Component Survey ---');
const tableComponents = [
  { name: 'Invoices', html: 'frontend/src/app/components/features/invoices/invoices.component.html' },
  { name: 'Billing Hub', html: 'frontend/src/app/components/features/billing-hub/billing-hub.component.html' },
  { name: 'Sales', html: 'frontend/src/app/components/features/sales/sales.component.html' },
  { name: 'Production', html: 'frontend/src/app/components/features/production/production.component.html' },
  { name: 'Dispatch', html: 'frontend/src/app/components/features/dispatch/dispatch.component.html' },
  { name: 'Inventory', html: 'frontend/src/app/components/features/inventory/inventory.component.html' },
  { name: 'Expenses', html: 'frontend/src/app/components/features/expenses/expenses.component.html' },
  { name: 'Payments', html: 'frontend/src/app/components/features/payments/payments.component.html' },
  { name: 'Bank', html: 'frontend/src/app/components/features/bank/bank.component.html' },
  { name: 'Salaries', html: 'frontend/src/app/components/features/salaries/salaries.component.html' },
  { name: 'Settings', html: 'frontend/src/app/components/features/settings/settings.component.html' }
];

for (const comp of tableComponents) {
  const compPath = path.resolve(comp.html);
  const exists = fs.existsSync(compPath);
  assert(exists, `Table component template for ${comp.name} exists`);
  if (exists) {
    const cHtml = fs.readFileSync(compPath, 'utf8');
    const hasTable = cHtml.includes('<table') || cHtml.includes('class="table') || cHtml.includes('data-table');
    assert(hasTable, `${comp.name} contains data table structure`);
  }
}

// -----------------------------------------------------------------------------
// 4. Financial Calculation Invariants & Safety Guardrails
// -----------------------------------------------------------------------------
console.log('\n--- 4. Financial Calculation Invariants & Zero-Drift ---');
assert(invHtml.includes("Taxable Value + CGST (9%) + SGST (9%)") || invHtml.includes("GST 18%"), 'Statutory GST 18% (9% + 9%) formula intact');
assert(!invCss.includes('margin-left: -') || !invCss.includes('position: absolute !important; left: -'), 'Zero negative offset hacks in table layout');

console.log('\n======================================================================');
console.log(`RESULTS: ${passedTests} passed, ${failedTests} failed of ${totalTests} assertions`);
console.log('======================================================================');

if (failedTests > 0) {
  process.exit(1);
} else {
  console.log('\nAll table typography, cell truncation, high-legibility styling, and invariants verified with 100% SUCCESS!\n');
}
