const fs = require('fs');

const files = [
  'frontend/src/app/components/features/invoices/invoices.component.html',
  'frontend/src/app/components/features/billing-hub/billing-hub.component.html',
  'frontend/src/app/components/features/dispatch/dispatch.component.html',
  'frontend/src/app/components/features/expenses/expenses.component.html',
  'frontend/src/app/components/features/payments/payments.component.html',
  'frontend/src/app/components/features/salaries/salaries.component.html',
  'frontend/src/app/components/features/sales/sales.component.html'
];

files.forEach(f => {
  if (fs.existsSync(f)) {
    const content = fs.readFileSync(f, 'utf8');
    console.log('\n=== FILE: ' + f + ' ===');
    const regex = /<div[^>]*class=["'][^"']*(modal|voucher|dossier|overlay|print)[^"']*["'][^>]*>/gi;
    let match;
    let count = 0;
    while ((match = regex.exec(content)) !== null && count < 10) {
      console.log('  ' + match[0].substring(0, 100));
      count++;
    }
  }
});
