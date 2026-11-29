const fs = require('fs');
const dHtml = fs.readFileSync('frontend/src/app/components/features/dispatch/dispatch.component.html', 'utf8');
const lines = dHtml.split('\n');
lines.forEach((l, i) => {
  if (l.includes('(click)="') && (l.includes('Dossier') || l.includes('open') || l.includes('view') || l.includes('inspect') || l.includes('Challan') || l.includes('Dispatch'))) {
    console.log(`Line ${i+1}: ${l.trim()}`);
  }
});
