const fs = require('fs');
const path = require('path');
const baseDir = path.resolve('frontend/src/app/components/features');
const dirs = fs.readdirSync(baseDir);

console.log('--- SCANNING ALL COMPONENT STYLES FOR THEAD BACKGROUNDS ---');

const found = [];

for (const dir of dirs) {
  const p = path.join(baseDir, dir);
  if (!fs.statSync(p).isDirectory()) continue;
  const files = fs.readdirSync(p).filter(f => f.endsWith('.css'));
  for (const f of files) {
    const filePath = path.join(p, f);
    const content = fs.readFileSync(filePath, 'utf8');
    const matches = content.match(/[^{}]*(?:thead|\bth\b)[^{}]*\{[^}]*\}/g);
    if (matches) {
      matches.forEach(m => {
        if (m.includes('background') && (m.includes('#f8fafc') || m.includes('var(--bg-canvas') || m.includes('var(--bg-hover') || m.includes('#fff') || m.includes('white') || m.includes('#eef2f6'))) {
          found.push({
            tab: dir,
            file: f,
            rule: m.replace(/\s+/g, ' ').trim()
          });
        }
      });
    }
  }
}

console.log('Found', found.length, 'non-emerald thead/th rules in components:');
found.forEach(item => {
  console.log('[' + item.tab + '/' + item.file + ']: ' + item.rule.substring(0, 100));
});
