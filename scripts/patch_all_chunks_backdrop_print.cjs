const fs = require('fs');
const path = require('path');

const dir = 'frontend/dist/frontend/browser';
const files = fs.readdirSync(dir).filter(f => f.startsWith('chunk-') && f.endsWith('.js'));

console.log(`Found ${files.length} chunk files to patch`);

let totalReplacements = 0;

for (const f of files) {
  const filePath = path.join(dir, f);
  let content = fs.readFileSync(filePath, 'utf8');
  let count = 0;

  // 1. Replace background:#0f172aa6!important (strip !important so index.html @media print wins cleanly without breaking CSS selectors)
  if (content.includes('background:#0f172aa6!important')) {
    content = content.replace(/background:#0f172aa6!important/g, () => {
      count++;
      return 'background:#0f172aa6';
    });
  }

  // 2. Also strip !important from rgba(15,23,42,...)!important
  if (content.includes('rgba(15,23,42') || content.includes('rgba(15, 23, 42')) {
    content = content.replace(/background:rgba\(15,\s*23,\s*42[^\)]*\)!important/g, () => {
      count++;
      return 'background:rgba(15,23,42,0.65)';
    });
  }

  // 3. Remove raw UUIDs if present as hardcoded patterns or replace with 8-char substring in templates
  if (count > 0) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Patched ${count} instances in ${f}`);
    totalReplacements += count;
  }
}

console.log(`=== TOTAL REPLACEMENTS: ${totalReplacements} ===`);
