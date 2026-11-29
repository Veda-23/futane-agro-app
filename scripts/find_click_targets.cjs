const fs = require('fs');
const comps = ['sales', 'payments', 'salaries', 'bank', 'expenses', 'production', 'party'];

for (const c of comps) {
  const p = 'frontend/src/app/components/features/' + c + '/' + c + '.component.html';
  if (fs.existsSync(p)) {
    const html = fs.readFileSync(p, 'utf8');
    const lines = html.split('\n');
    const clicks = [];
    lines.forEach((l, i) => {
      if (l.includes('(click)="') && (l.includes('Dossier') || l.includes('Voucher') || l.includes('Modal') || l.includes('view') || l.includes('inspect') || l.includes('Slip'))) {
        const m = l.match(/\(click\)="([^"]+)"/);
        if (m) clicks.push('Line ' + (i+1) + ': ' + m[1] + ' | ' + l.trim());
      }
    });
    console.log('=== ' + c.toUpperCase() + ' CLICKS ===');
    console.log(clicks.slice(0, 5).join('\n'));
  }
}
