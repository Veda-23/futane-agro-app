const fs = require('fs');
const path = require('path');
const dir = 'frontend/dist/frontend/browser';
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.js') || x.endsWith('.css') || x.endsWith('.html'))) {
  const c = fs.readFileSync(path.join(dir, f), 'utf8');
  if (c.includes('#0B47D4') || c.includes('#0066FF') || c.includes('11, 71, 212') || c.includes('11,71,212')) {
    console.log(f + ': contains blue reference');
  }
}
