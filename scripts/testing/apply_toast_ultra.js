const fs = require('fs');
const path = require('path');

const toastFinalStyle = `
<style id="futane-toast-ultra-override">
/* FORCED ABSOLUTE VISIBILITY FOR TOAST HEADING */
.futane-toast-popup .futane-toast-heading,
.futane-toast-heading,
div[class*="futane-toast-heading"] {
  display: block !important;
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif !important;
  font-weight: 700 !important;
  font-size: 13.5px !important;
  line-height: 1.25 !important;
  color: #064e3b !important;
  margin: 0 0 2px 0 !important;
  padding: 0 !important;
  visibility: visible !important;
  opacity: 1 !important;
  height: auto !important;
  min-height: 16px !important;
  overflow: visible !important;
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

body.dark-theme .futane-toast-popup.futane-toast-error .futane-toast-heading,
[data-theme="dark"] .futane-toast-popup.futane-toast-error .futane-toast-heading {
  color: #fda4af !important;
}

body.dark-theme .futane-toast-popup.futane-toast-warning .futane-toast-heading,
[data-theme="dark"] .futane-toast-popup.futane-toast-warning .futane-toast-heading {
  color: #fde68a !important;
}

body.dark-theme .futane-toast-popup.futane-toast-info .futane-toast-heading,
[data-theme="dark"] .futane-toast-popup.futane-toast-info .futane-toast-heading {
  color: #7dd3fc !important;
}
</style>
`;

const targets = [
  'frontend/src/index.html',
  'frontend/dist/frontend/browser/index.html'
];

for (const relPath of targets) {
  const fullPath = path.resolve(relPath);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    // Remove previous ultra override if any
    content = content.replace(/<style id="futane-toast-ultra-override">[\s\S]*?<\/style>/g, '');
    // Insert right before </head>
    content = content.replace('</head>', toastFinalStyle + '\n</head>');
    fs.writeFileSync(fullPath, content, 'utf8');
    console.log(`Updated ${relPath} with ultra override before </head>`);
  }
}
