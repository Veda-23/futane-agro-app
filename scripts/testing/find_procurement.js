const fs = require('fs');
const path = require('path');
const dir = 'frontend/dist/frontend/browser';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
for (const file of files) {
  const content = fs.readFileSync(path.join(dir, file), 'utf8');
  const idx = content.indexOf('procurement batches');
  if (idx !== -1) {
    console.log(`Found in ${file} at ${idx}:`);
    console.log(content.substring(Math.max(0, idx - 200), idx + 200));
  }
}
