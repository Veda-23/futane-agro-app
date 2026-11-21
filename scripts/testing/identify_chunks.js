const fs = require('fs');
const path = require('path');
const dir = 'frontend/dist/frontend/browser';
const chunks = ['chunk-4BUUYASA.js', 'chunk-LGI6A243.js', 'chunk-PFFDZEDN.js', 'chunk-QCR3BGI4.js', 'chunk-SQQGWVG7.js'];

for (const ch of chunks) {
  const c = fs.readFileSync(path.join(dir, ch), 'utf8');
  const m = c.match(/export\s*\{[^}]*\}/g) || [];
  console.log(ch + ':', m.join(', '));
}
