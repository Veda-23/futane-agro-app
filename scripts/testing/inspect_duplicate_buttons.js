const fs = require('fs');

const files = [
  'frontend/src/app/components/features/expenses/expenses.component.html',
  'frontend/src/app/components/features/payments/payments.component.html',
  'frontend/src/app/components/features/salaries/salaries.component.html',
  'frontend/src/app/components/features/dispatch/dispatch.component.html',
  'frontend/src/app/components/features/billing-hub/billing-hub.component.html'
];

files.forEach(f => {
  if (fs.existsSync(f)) {
    const content = fs.readFileSync(f, 'utf8');
    console.log('=== ' + f + ' ===');
    const lines = content.split('\n');
    lines.forEach((l, idx) => {
      if (l.includes('close') && (l.includes('btn') || l.includes('button'))) {
        console.log((idx+1) + ': ' + l.trim());
      }
    });
  }
});
