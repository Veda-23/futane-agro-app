const fs = require('fs');

const comps = ['sales', 'payments', 'salaries', 'production', 'party', 'bank', 'expenses'];

for (const c of comps) {
  const htmlPath = 'frontend/src/app/components/features/' + c + '/' + c + '.component.html';
  if (fs.existsSync(htmlPath)) {
    const html = fs.readFileSync(htmlPath, 'utf8');
    console.log(`\n================== ${c.toUpperCase()} ==================`);
    
    // Look for modal/dialog openings
    const lines = html.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes('*ngIf') && (line.includes('modal') || line.includes('Modal') || line.includes('Dossier') || line.includes('Slip') || line.includes('Voucher') || line.includes('selected') || line.includes('view') || line.includes('show'))) {
        console.log(`Line ${i+1}: ${line.trim()}`);
        console.log(`  Next lines: ${lines.slice(i+1, i+6).map(l => l.trim()).join(' | ')}`);
      }
    }
  }
}
