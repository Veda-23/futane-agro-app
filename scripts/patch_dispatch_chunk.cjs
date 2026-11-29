const fs = require('fs');
const path = require('path');

const chunkPath = path.resolve('frontend/dist/frontend/browser/chunk-Z7MHXVEH.js');
let content = fs.readFileSync(chunkPath, 'utf8');

// Patch dossier-squircle-icon in chunk-Z7MHXVEH.js
content = content.replace(
  /\.dossier-squircle-icon\[_ngcontent-%COMP%\]\{[^}]+\}/g,
  '.dossier-squircle-icon[_ngcontent-%COMP%]{width:44px!important;height:44px!important;border-radius:12px!important;background:linear-gradient(135deg,#065f46,#047857)!important;color:#fff!important;display:flex!important;align-items:center!important;justify-content:center!important;font-size:20px!important;flex-shrink:0!important;border:none!important;box-shadow:0 4px 12px #065f4647!important}'
);

// Patch btn-close-modal in chunk-Z7MHXVEH.js
content = content.replace(
  /\.btn-close-modal\[_ngcontent-%COMP%\]\{[^}]+\}/g,
  '.btn-close-modal[_ngcontent-%COMP%]{width:36px!important;height:36px!important;border-radius:50%!important;background:#f8fafc!important;border:1px solid #e2e8f0!important;color:#64748b!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;cursor:pointer!important;transition:all .2s cubic-bezier(.4,0,.2,1)!important}'
);

// Patch btn-close-modal:hover in chunk-Z7MHXVEH.js
content = content.replace(
  /\.btn-close-modal\[_ngcontent-%COMP%\]:hover\{[^}]+\}/g,
  '.btn-close-modal[_ngcontent-%COMP%]:hover{background:#fee2e2!important;border-color:#fecaca!important;color:#ef4444!important;transform:rotate(90deg) scale(1.06)!important}'
);

// Patch print media query to hide dossier-top-bar explicitly
content = content.replace(
  /\.dossier-header-bar\[_ngcontent-%COMP%\]/g,
  '.dossier-top-bar[_ngcontent-%COMP%],.dossier-header-bar[_ngcontent-%COMP%]'
);

fs.writeFileSync(chunkPath, content, 'utf8');
console.log('Successfully patched chunk-Z7MHXVEH.js with emerald squircle, circular close button, and print suppression!');
