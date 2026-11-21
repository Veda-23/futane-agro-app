const fs = require('fs');
const path = require('path');

const featureDir = 'frontend/src/app/components/features';
const features = fs.readdirSync(featureDir);

console.log('Auditing all features:');
for (const feat of features) {
  const featPath = path.join(featureDir, feat);
  if (!fs.statSync(featPath).isDirectory()) continue;

  const htmlFiles = fs.readdirSync(featPath).filter(f => f.endsWith('.html'));
  const cssFiles = fs.readdirSync(featPath).filter(f => f.endsWith('.css'));

  for (const hf of htmlFiles) {
    const fullHtml = path.join(featPath, hf);
    const content = fs.readFileSync(fullHtml, 'utf8');

    // Look for Actions column
    const hasActionsTh = /ACTIONS|Actions|th-actions|col-actions|table-action/i.test(content);
    if (!hasActionsTh) continue;

    // Find table action buttons
    const btnMatches = content.match(/<button[^>]*class=["'][^"']*["'][^>]*>[\s\S]*?<\/button>/gi) || [];
    const actionBtns = btnMatches.filter(b => /edit|delete|trash|pencil|eye|dossier|view|dispatch|pay/i.test(b) && !b.includes('header') && !b.includes('btn-primary') && !b.includes('btn-close'));

    console.log(`\n=== Feature: ${feat} (${hf}) ===`);
    console.log(`Action buttons count in template: ${actionBtns.length}`);
    const classesUsed = new Set();
    actionBtns.forEach(b => {
      const m = b.match(/class=["']([^"']*)["']/);
      if (m) m[1].split(/\s+/).forEach(c => classesUsed.add(c));
    });
    console.log('Classes on action buttons:', Array.from(classesUsed).join(', '));
  }
}
