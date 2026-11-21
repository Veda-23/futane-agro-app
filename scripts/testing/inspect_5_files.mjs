import fs from 'fs';

const files = [
  'frontend/src/app/components/features/billing-hub/billing-hub.component.css',
  'frontend/src/app/components/features/party/party.component.css',
  'frontend/src/app/components/features/payments/payments.component.css',
  'frontend/src/app/components/features/sales/sales.component.css',
  'frontend/src/app/components/features/settings/settings.component.css'
];

files.forEach(f => {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((l, idx) => {
    if ((l.includes('#1e293b') || l.includes('#475569')) && lines.slice(Math.max(0, idx - 10), idx + 5).some(x => x.includes('thead'))) {
      console.log(f + ':' + (idx + 1) + ': ' + l.trim());
    }
  });
});

