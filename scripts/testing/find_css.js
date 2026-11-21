const fs = require('fs');
const css = fs.readFileSync('frontend/dist/frontend/browser/styles-2NXL3JDF.css', 'utf8');
let idx = 0;
while ((idx = css.indexOf('futane-toast-heading', idx)) !== -1) {
  console.log('--- FOUND AT ' + idx + ' ---');
  console.log(css.substring(Math.max(0, idx - 50), idx + 200));
  idx += 20;
}
