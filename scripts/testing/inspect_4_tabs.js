const fs = require('fs');
const files = [
  'frontend/src/app/components/features/invoices/invoices.component.css',
  'frontend/src/app/components/features/billing-hub/billing-hub.component.css',
  'frontend/src/app/components/features/salaries/salaries.component.css',
  'frontend/src/app/components/features/audit-logs/audit-logs.component.css'
];

for (const f of files) {
  if (!fs.existsSync(f)) { console.log('Missing:', f); continue; }
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  console.log('\n=== FILE:', f, 'total lines:', lines.length);
  lines.forEach((l, idx) => {
    if (l.match(/(thead|\bth\b|table\b)/i) && (l.includes('{') || l.includes('padding') || l.includes('height') || l.includes('background') || l.includes('color'))) {
      console.log(`L${idx+1}: ${l.trim()}`);
    }
  });
}
