const fs = require('fs');

const cssFiles = [
  'frontend/src/app/components/features/bank/bank.component.css',
  'frontend/src/app/components/features/dispatch/dispatch.component.css',
  'frontend/src/app/components/features/expenses/expenses.component.css',
  'frontend/src/app/components/features/party/party.component.css',
  'frontend/src/app/components/features/payments/payments.component.css',
  'frontend/src/app/components/features/production/production.component.css',
  'frontend/src/app/components/features/salaries/salaries.component.css',
  'frontend/src/app/components/features/sales/sales.component.css',
  'frontend/src/app/components/features/transports/transports.component.css'
];

let totalCleaned = 0;

for (const file of cssFiles) {
  if (!fs.existsSync(file)) continue;
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Remove "body * { visibility: hidden; }" patterns
  content = content.replace(/body\s*\*\s*\{\s*visibility:\s*hidden;?\s*\}/g, '/* body visibility reset */');

  // Remove "* { visibility: visible !important; }" patterns on dialog children that unhide buttons
  content = content.replace(/(\.[a-zA-Z0-9_-]+(?:dialog|container|card|sheet))\s*\*\s*\{\s*visibility:\s*visible\s*!important;?\s*\}/g, '$1 { visibility: visible !important; }');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Cleaned print overrides in:', file);
    totalCleaned++;
  }
}

console.log('Total files cleaned:', totalCleaned);
