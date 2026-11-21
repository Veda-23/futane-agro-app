const fs = require('fs');
const c = fs.readFileSync('frontend/dist/frontend/browser/chunk-5LNVWMUV.js', 'utf8');
let idx = 0;
while ((idx = c.indexOf('#0B47D4', idx)) !== -1) {
  console.log('0B47D4 at', idx, c.substring(Math.max(0, idx - 40), idx + 60));
  idx += 10;
}
