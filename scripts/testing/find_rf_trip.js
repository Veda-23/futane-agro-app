const fs = require('fs');
const path = require('path');
const dir = 'frontend/dist/frontend/browser';
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.js'))) {
  const c = fs.readFileSync(path.join(dir, f), 'utf8');
  if (c.includes('Register Freight Trip')) {
    console.log('Chunk with Register Freight Trip:', f);
  }
}
