const fs = require('fs');
const path = require('path');

const targetFiles = [
  'frontend/src/styles.scss',
  'frontend/src/app/components/features/analytics/analytics.component.css',
  'frontend/src/app/components/features/audit-logs/audit-logs.component.css',
  'frontend/src/app/components/features/bank/bank.component.css',
  'frontend/src/app/components/features/billing-hub/billing-hub.component.css',
  'frontend/src/app/components/features/dispatch/dispatch.component.css',
  'frontend/src/app/components/features/drivers/drivers.component.css',
  'frontend/src/app/components/features/employees/employees.component.css',
  'frontend/src/app/components/features/expenses/expenses.component.css',
  'frontend/src/app/components/features/inventory/inventory.component.css',
  'frontend/src/app/components/features/invoices/invoices.component.css',
  'frontend/src/app/components/features/machines/machines.component.css',
  'frontend/src/app/components/features/party/party.component.css',
  'frontend/src/app/components/features/payments/payments.component.css',
  'frontend/src/app/components/features/production/production.component.css',
  'frontend/src/app/components/features/raw-materials/raw-materials.component.css',
  'frontend/src/app/components/features/salaries/salaries.component.css',
  'frontend/src/app/components/features/sales/sales.component.css',
  'frontend/src/app/components/features/settings/settings.component.css',
  'frontend/src/app/components/features/transports/transports.component.css',
  'frontend/src/app/components/features/vendors/vendors.component.css'
];

let totalChanges = 0;

for (const relPath of targetFiles) {
  const filePath = path.resolve(__dirname, '..', relPath);
  if (!fs.existsSync(filePath)) {
    console.log('Skipping missing:', filePath);
    continue;
  }

  let code = fs.readFileSync(filePath, 'utf8');
  const original = code;

  // 1. Replace pale mint gradient with Imperial Forest Emerald gradient
  code = code.replace(/linear-gradient\(180deg,\s*#ecfdf5\s+0%,\s*#e1f5eb\s+100%\)/g, 'linear-gradient(180deg, #064E3B 0%, #047857 100%)');
  code = code.replace(/linear-gradient\(180deg,\s*#dcfce7\s+0%,\s*#d1fae5\s+100%\)/g, 'linear-gradient(180deg, #047857 0%, #064E3B 100%)');

  // 2. Replace pastel background-color on table headers
  code = code.replace(/background-color:\s*#ecfdf5/g, 'background-color: #064E3B');
  code = code.replace(/background-color:\s*#d1fae5/g, 'background-color: #047857');

  // 3. Update borders: bottom border becomes dark contrast #022c22, top border subtle translucent
  code = code.replace(/border-top:\s*1px solid #ccebd7/g, 'border-top: 1px solid rgba(255, 255, 255, 0.15)');
  code = code.replace(/border-bottom:\s*2px solid #059669/g, 'border-bottom: 2px solid #022c22');

  if (code !== original) {
    fs.writeFileSync(filePath, code, 'utf8');
    totalChanges++;
    console.log(`Updated: ${relPath}`);
  }
}

console.log(`Total files updated: ${totalChanges}`);
