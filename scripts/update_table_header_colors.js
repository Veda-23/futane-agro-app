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

for (const relPath of targetFiles) {
  const filePath = path.resolve(__dirname, '..', relPath);
  if (!fs.existsSync(filePath)) continue;

  let code = fs.readFileSync(filePath, 'utf8');

  // Replace text color right after background-color: #064E3B
  code = code.replace(/(background-color:\s*#064E3B\s*!important;\s*)color:\s*#064e3b(\s*!important;)/gi, '$1color: #ffffff$2');
  code = code.replace(/(color:\s*#064e3b\s*!important;\s*)background-color:\s*#064E3B(\s*!important;)/gi, 'color: #ffffff$2\n  background-color: #064E3B$2');

  // Replace hover text color
  code = code.replace(/color:\s*#022c22\s*!important;/gi, 'color: #ffffff !important;');

  // Replace sort icon colors in thead th
  code = code.replace(/(table thead th.*i\.bi[^}]*color:\s*)#059669(\s*!important;)/gi, '$1#a7f3d0$2');

  fs.writeFileSync(filePath, code, 'utf8');
  console.log('Processed:', relPath);
}
