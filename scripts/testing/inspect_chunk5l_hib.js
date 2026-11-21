const fs = require('fs');
const c = fs.readFileSync('frontend/dist/frontend/browser/chunk-5LNVWMUV.js', 'utf8');
let idx = 0;
while ((idx = c.indexOf('.header-icon-box', idx)) !== -1) {
  console.log('chunk-5LNVWMUV.js .header-icon-box: ' + c.substring(idx, idx + 250));
  idx += 20;
}
idx = 0;
while ((idx = c.indexOf('.btn-header-primary', idx)) !== -1) {
  console.log('chunk-5LNVWMUV.js .btn-header-primary: ' + c.substring(idx, idx + 250));
  idx += 20;
}
