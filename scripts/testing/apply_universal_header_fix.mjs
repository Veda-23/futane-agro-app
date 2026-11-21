import fs from 'fs';
import path from 'path';

// 1. Clean styles.scss of all legacy overrides
console.log('1. Patching frontend/src/styles.scss...');
const stylesPath = 'frontend/src/styles.scss';
let scss = fs.readFileSync(stylesPath, 'utf8');

// Replace lines 1165-1176
scss = scss.replace(
  /\.table thead th,\s*\.enterprise-table thead th\s*\{[^}]*background-color:\s*var\(--bg-hover\)[^}]*\}/gs,
  `.table thead th,
.enterprise-table thead th {
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  font-weight: 700 !important;
  font-size: 11.5px !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  padding: 0 12px !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
}`
);

// Replace lines 3250-3263
scss = scss.replace(
  /\.table thead th,\s*\.enterprise-table thead th\s*\{[^}]*letter-spacing:\s*0\.04em[^}]*\}/gs,
  `.table thead th,
.enterprise-table thead th {
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  color: #064e3b !important;
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
  vertical-align: middle !important;
  white-space: nowrap !important;
}`
);

// Replace line 6562-6575
scss = scss.replace(
  /thead th,\s*th\.sortable-th,\s*\.table-header-row th\s*\{[^}]*Plus Jakarta Sans[^}]*\}/gs,
  `thead th,
th.sortable-th,
.table-header-row th {
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  padding: 0 12px !important;
  height: 42px !important;
  min-height: 42px !important;
  line-height: 40px !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
}`
);

// Replace lines 8325-8339
scss = scss.replace(
  /thead th,\s*th\s*\{[^}]*letter-spacing:\s*0\.03em[^}]*\}/gs,
  `thead th,
th {
  height: 42px !important;
  min-height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  font-weight: 700 !important;
  font-size: 11.5px !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
  vertical-align: middle !important;
  white-space: nowrap !important;
}`
);

// Replace line 12245
scss = scss.replace(
  /background:\s*var\(--bg-canvas,\s*#f8fafc\)\s*!important;\s*color:\s*var\(--text-secondary,\s*#475569\)\s*!important;/g,
  `background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
background-color: #ecfdf5 !important;
color: #064e3b !important;
border-top: 1px solid #ccebd7 !important;
border-bottom: 2px solid #059669 !important;`
);

// Replace any remaining `background: #f8fafc !important;\s*color: #475569 !important;` on table thead th
scss = scss.replace(
  /background:\s*#f8fafc\s*!important;\s*color:\s*#475569\s*!important;/g,
  `background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
background-color: #ecfdf5 !important;
color: #064e3b !important;`
);

fs.writeFileSync(stylesPath, scss);
console.log('styles.scss successfully patched!');

// 2. Patch all component CSS files
console.log('\n2. Scanning and patching component CSS files...');
function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) results = results.concat(walk(file));
    else if (file.endsWith('.css')) results.push(file);
  });
  return results;
}

const cssFiles = walk('frontend/src/app/components/features');
let patchedCount = 0;

cssFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  // Replace legacy dark slate / gray table headers
  if (content.includes('#475569') || content.includes('#f8fafc') || content.includes('#1e293b') || content.includes('padding: 10px') || content.includes('padding: 14px')) {
    // Replace thead th rules that force #475569 or #f8fafc
    const old1 = content;
    content = content.replace(
      /background:\s*(?:var\(--bg-canvas,\s*#f8fafc\)|#f8fafc|var\(--bg-hover\)|#f1f5f9)[^;]*;\s*color:\s*(?:var\(--text-secondary,\s*#475569\)|#475569|#1e293b)[^;]*;/g,
      `background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;`
    );

    // Replace padding on density variants for table header
    content = content.replace(
      /\.density-comfortable\s+[^}]*thead\s+tr\s+th\s*\{[^}]*padding:\s*10px\s+14px\s*!important;[^}]*\}/g,
      `$0\n.density-comfortable thead tr th, .density-comfortable .sticky-thead tr th { padding: 0 12px !important; height: 42px !important; line-height: 40px !important; }`
    );

    content = content.replace(
      /\.density-spacious\s+[^}]*thead\s+tr\s+th\s*\{[^}]*padding:\s*14px[^}]*\}/g,
      `$0\n.density-spacious thead tr th, .density-spacious .sticky-thead tr th { padding: 0 12px !important; height: 42px !important; line-height: 40px !important; }`
    );

    if (content !== old1) {
      fs.writeFileSync(file, content);
      patchedCount++;
      console.log('Patched component:', path.basename(file));
    }
  }
});

console.log(`Patched ${patchedCount} component CSS files successfully!`);

