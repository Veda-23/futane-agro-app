const fs = require('fs');
const path = require('path');

// 1. Replace sidebar-offset calc(50% + 120px) in all feature component CSS files
const featuresDir = path.resolve('frontend/src/app/components/features');
let cssModified = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.css')) {
      let content = fs.readFileSync(full, 'utf8');
      const updated = content.replace(/left:\s*calc\(50%\s*\+\s*\(var\(--sidebar-width,\s*240px\)\s*\/\s*2\)\)\s*!important;/g, 'left: 50% !important;');
      if (updated !== content) {
        fs.writeFileSync(full, updated, 'utf8');
        cssModified++;
        console.log('Cleaned sidebar offset in:', path.relative(featuresDir, full));
      }
    }
  }
}
walk(featuresDir);

// 2. Clean legacy left: 50% / transform overrides in styles.scss (lines ~5086-5205)
const stylesPath = path.resolve('frontend/src/styles.scss');
let styles = fs.readFileSync(stylesPath, 'utf8');
const blockRegex = /@media \(min-width: 1025px\) \{\s*\/\* Mathematical Workspace Centering[\s\S]*?left:\s*50%\s*!important;\s*transform:\s*translate\(-50%,\s*-50%\)\s*!important;\s*\}\s*\}/m;
if (blockRegex.test(styles)) {
  styles = styles.replace(blockRegex, '/* Legacy sidebar-offset centering removed; handled universally by futane-master-popcard-and-print-standards */');
  console.log('Cleaned legacy centering block in styles.scss');
}
// Also replace any remaining `left: 50% !important;\n      transform: translate(-50%, -50%) !important;` in styles.scss
styles = styles.replace(/left:\s*50%\s*!important;\s*\r?\n\s*transform:\s*translate\(-50%,\s*-50%\)\s*!important;/g, 'left: auto !important;\n      transform: none !important;');
fs.writeFileSync(stylesPath, styles, 'utf8');

// 3. Update index.html with descendant combinators + sibling combinators + Expenses block fixes
const indexPath = path.resolve('frontend/src/index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');

const oldChildRule = /\/\* 2\. MASTER DIALOG CENTERING & BOX METRICS \(CHILD VS SIBLING\) \*\/[\s\S]*?\/\* 2b\. GOLD STANDARD/;
const newChildRule = `/* 2. MASTER DIALOG CENTERING & BOX METRICS (DESCENDANT VS SIBLING) */
  html body .app-container.app-container:not(.x):not(.y) [class*="-overlay"] [class*="-dialog"],
  html body .app-container.app-container:not(.x):not(.y) [class*="-backdrop"] [class*="-dialog"],
  html body .app-container.app-container:not(.x):not(.y) [class*="-overlay"] [class*="-modal-card"],
  html body .app-container.app-container:not(.x):not(.y) [class*="-backdrop"] [class*="-modal-card"],
  html body .app-container.app-container:not(.x):not(.y) [class*="-backdrop"] .modal-dialog-voucher,
  html body .app-container.app-container:not(.x):not(.y) [class*="-backdrop"] .voucher-modal-container,
  html body .app-container.app-container:not(.x):not(.y) [class*="-overlay"] .voucher-modal-container,
  html body .app-container.app-container:not(.x):not(.y) [class*="-backdrop"] .dossier-modal-container,
  html body .app-container.app-container:not(.x):not(.y) [class*="-overlay"] .sales-dossier-modal {
    position: relative !important;
    margin: auto !important;
    top: auto !important;
    left: auto !important;
    right: auto !important;
    bottom: auto !important;
    transform: none !important;
    -webkit-transform: none !important;
    animation: none !important;
  }

  html body .app-container.app-container:not(.x):not(.y) [class*="-backdrop"] + [class*="-dialog"],
  html body .app-container.app-container:not(.x):not(.y) [class*="-overlay"] + [class*="-dialog"],
  html body .app-container.app-container:not(.x):not(.y) [class*="-backdrop"] + .dossier-modal-container,
  html body .app-container.app-container:not(.x):not(.y) [class*="-overlay"] + .dossier-modal-container,
  html body .app-container.app-container:not(.x):not(.y) [class*="-backdrop"] + [class*="-modal-container"] {
    position: fixed !important;
    top: 50% !important;
    left: 50% !important;
    right: auto !important;
    bottom: auto !important;
    transform: translate(-50%, -50%) !important;
    -webkit-transform: translate(-50%, -50%) !important;
    margin: 0 !important;
    z-index: 100000 !important;
    animation: none !important;
  }

  .voucher-printable-sheet,
  .dispatch-printable-sheet,
  .sales-printable-sheet,
  .dossier-printable-sheet,
  .printable-production-sheet,
  .party-dossier-sheet,
  .voucher-desc-card {
    display: block !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }
  .voucher-printable-sheet,
  .dispatch-printable-sheet,
  .sales-printable-sheet,
  .dossier-printable-sheet,
  .printable-production-sheet,
  .party-dossier-sheet {
    overflow-y: auto !important;
    padding: 24px 28px !important;
  }
  .letterhead-header {
    display: flex !important;
    justify-content: space-between !important;
    align-items: flex-start !important;
    gap: 16px !important;
    margin-bottom: 14px !important;
  }
  .letterhead-brand {
    display: flex !important;
    align-items: center !important;
    gap: 14px !important;
  }

  /* 2b. GOLD STANDARD`;

if (oldChildRule.test(indexHtml)) {
  indexHtml = indexHtml.replace(oldChildRule, newChildRule);
  fs.writeFileSync(indexPath, indexHtml, 'utf8');
  console.log('Updated src/index.html successfully');
}

console.log('Total CSS files cleaned:', cssModified);
