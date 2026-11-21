const fs = require('fs');
const path = require('path');

const chunkPath = path.resolve(__dirname, '../frontend/dist/frontend/browser/chunk-SDVIDEQN.js');
let content = fs.readFileSync(chunkPath, 'utf8');

const target = '<div class="futane-toast-heading">${r}</div>';
const replacement = '<div class="futane-toast-heading" style="color:${t===\'error\'?\'#881337\':t===\'warning\'?\'#78350f\':t===\'info\'?\'#075985\':\'#064e3b\'}!important;font-weight:700!important;font-size:13.5px!important;display:block!important;visibility:visible!important;opacity:1!important;">${r}</div>';

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync(chunkPath, content, 'utf8');
  console.log('Successfully patched chunk-SDVIDEQN.js with bulletproof inline styles!');
} else {
  console.log('Target already patched or not found in chunk-SDVIDEQN.js');
}

// Also update index.html to put the toast styles AFTER link tags
const indexPath = path.resolve(__dirname, '../frontend/dist/frontend/browser/index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');

const toastOverride = `
<style id="futane-toast-final-override">
.futane-toast-popup .futane-toast-heading,
.futane-toast-heading {
  display: block !important;
  font-family: inherit !important;
  font-weight: 700 !important;
  font-size: 13.5px !important;
  line-height: 1.25 !important;
  color: #064e3b !important;
  margin-bottom: 2px !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.futane-toast-popup.futane-toast-success .futane-toast-heading {
  color: #064e3b !important;
}
.futane-toast-popup.futane-toast-error .futane-toast-heading {
  color: #881337 !important;
}
.futane-toast-popup.futane-toast-warning .futane-toast-heading {
  color: #78350f !important;
}
.futane-toast-popup.futane-toast-info .futane-toast-heading {
  color: #075985 !important;
}
body.dark-theme .futane-toast-popup.futane-toast-success .futane-toast-heading,
[data-theme="dark"] .futane-toast-popup.futane-toast-success .futane-toast-heading {
  color: #6ee7b7 !important;
}
</style>
`;

if (!indexHtml.includes('futane-toast-final-override')) {
  indexHtml = indexHtml.replace('</head>', toastOverride + '\n</head>');
  // Also add version hash to styles link to force cache revalidation
  indexHtml = indexHtml.replace('styles-2NXL3JDF.css', 'styles-2NXL3JDF.css?v=20261121_toast_v2');
  fs.writeFileSync(indexPath, indexHtml, 'utf8');
  console.log('Successfully injected final override and cache buster into index.html!');
} else {
  console.log('index.html already has final override');
}

const srcIndexPath = path.resolve(__dirname, '../frontend/src/index.html');
if (fs.existsSync(srcIndexPath)) {
  let srcHtml = fs.readFileSync(srcIndexPath, 'utf8');
  if (!srcHtml.includes('futane-toast-final-override')) {
    srcHtml = srcHtml.replace('</head>', toastOverride + '\n</head>');
    fs.writeFileSync(srcIndexPath, srcHtml, 'utf8');
    console.log('Successfully injected final override into frontend/src/index.html!');
  }
}

