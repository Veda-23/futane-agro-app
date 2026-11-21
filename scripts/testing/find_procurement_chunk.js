const fs = require('fs');
const content = fs.readFileSync('frontend/dist/frontend/browser/chunk-FKVX3Q67.js', 'utf8');
let idx = 0;
while ((idx = content.indexOf('procurement batches', idx)) !== -1) {
  console.log(`Found in chunk-FKVX3Q67.js at ${idx}:`);
  console.log(content.substring(Math.max(0, idx - 150), idx + 150));
  idx += 20;
}
