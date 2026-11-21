const fs = require('fs');
const path = require('path');

const cssSnippet = `
/* Universal Futane Toast Notification Heading Visibility Protection */
.futane-toast-popup .futane-toast-heading {
  display: block !important;
  font-family: inherit !important;
  font-weight: 700 !important;
  font-size: 13.5px !important;
  line-height: 1.25 !important;
  letter-spacing: -0.01em !important;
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
`;

const root = path.resolve(__dirname, '..');
const targets = [
  path.join(root, 'frontend', 'src', 'index.html'),
  path.join(root, 'frontend', 'dist', 'frontend', 'browser', 'index.html')
];

for (const target of targets) {
  if (fs.existsSync(target)) {
    let html = fs.readFileSync(target, 'utf8');
    if (!html.includes('futane-toast-heading {')) {
      html = html.replace('</style>', cssSnippet + '\n</style>');
      fs.writeFileSync(target, html, 'utf8');
      console.log('Successfully injected toast protection into ' + target);
    } else {
      console.log('Already present in ' + target);
    }
  } else {
    console.log('Target does not exist: ' + target);
  }
}
