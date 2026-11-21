const fs = require('fs');

const files = [
  'frontend/src/app/components/features/transports/transports.component.html',
  'frontend/src/app/components/features/payments/payments.component.html',
  'frontend/src/app/components/features/expenses/expenses.component.html',
  'frontend/src/app/components/features/salaries/salaries.component.html',
  'frontend/src/app/components/features/bank/bank.component.html',
  'frontend/src/app/components/features/dispatch/dispatch.component.html',
  'frontend/src/app/components/features/production/production.component.html'
];

for (const f of files) {
  const content = fs.readFileSync(f, 'utf8');
  const matches = content.match(/<div[^>]*table[^>]*>/g);
  console.log('FILE:', f);
  if (matches) {
    matches.slice(0, 3).forEach(m => console.log('  ', m));
  } else {
    console.log('  NO MATCH');
  }
}
