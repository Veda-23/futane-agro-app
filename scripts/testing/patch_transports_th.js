const fs = require('fs');
const path = 'frontend/dist/frontend/browser/chunk-QCR3BGI4.js';
let content = fs.readFileSync(path, 'utf8');

// Replace any th styling in enterprise-transports-table that has text-secondary or no background
const target = '.enterprise-transports-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%]{';
const idx = content.indexOf(target);
if (idx !== -1) {
  console.log('Found th rule:', content.substring(idx, idx + 350));
  // Replace to ensure all th have emerald background and white text
  content = content.replace(
    '.enterprise-transports-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%]{',
    '.enterprise-transports-table[_ngcontent-%COMP%]   th[_ngcontent-%COMP%]{background:linear-gradient(180deg,#064E3B 0%,#047857 100%)!important;background-color:#064E3B!important;color:#ffffff!important;'
  );
  fs.writeFileSync(path, content, 'utf8');
  console.log('Successfully injected emerald th rule into chunk-QCR3BGI4.js!');
} else {
  console.log('Target not found in chunk-QCR3BGI4.js');
}
