const fs = require('fs');
const path = require('path');
const dir = 'frontend/dist/frontend/browser';
const files = ['chunk-MTZB6NGW.js', 'chunk-BKF5RGIQ.js', 'chunk-CSQ2JR3I.js', 'chunk-NRXIXJFJ.js', 'chunk-YKCR6S2E.js'];

for (const f of files) {
  const c = fs.readFileSync(path.join(dir, f), 'utf8');
  let idx = 0;
  while ((idx = c.indexOf('.header-icon-box', idx)) !== -1) {
    console.log(f + ' .header-icon-box: ' + c.substring(idx, idx + 200));
    idx += 20;
  }
}
