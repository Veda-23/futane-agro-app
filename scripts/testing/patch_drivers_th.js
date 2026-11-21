const fs = require('fs');
const path = 'frontend/dist/frontend/browser/chunk-5BWJOYL2.js';
let content = fs.readFileSync(path, 'utf8');

const target = '.enterprise-drivers-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%]{';
const idx = content.indexOf(target);
if (idx !== -1) {
  console.log('Found drivers th rule:', content.substring(idx, idx + 350));
  content = content.replace(
    '.enterprise-drivers-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%]{',
    '.enterprise-drivers-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%]{background:linear-gradient(180deg,#064E3B 0%,#047857 100%)!important;background-color:#064E3B!important;color:#ffffff!important;'
  );
  fs.writeFileSync(path, content, 'utf8');
  console.log('Successfully injected emerald th rule into chunk-5BWJOYL2.js!');
} else {
  console.log('Drivers target not found in chunk-5BWJOYL2.js');
}
