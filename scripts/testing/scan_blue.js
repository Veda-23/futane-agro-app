const fs = require('fs');
const path = require('path');

const dir = 'frontend/src/app/components/features';
const files = [];

function walk(d) {
  for (const item of fs.readdirSync(d)) {
    const full = path.join(d, item);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (item.endsWith('.component.css')) files.push(full);
  }
}
walk(dir);

console.log('Scanning ' + files.length + ' component CSS files:');
for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const hasIcon = content.includes('.header-icon-box');
  const hasBlueIcon = content.includes('.header-icon-box') && (content.includes('#0B47D4') || content.includes('#0066FF') || content.includes('#2563eb'));
  const hasBlueBtn = (content.includes('.btn-header-primary') || content.includes('.btn-primary')) && (content.includes('#0B47D4') || content.includes('#0066FF'));
  if (hasBlueIcon || hasBlueBtn) {
    console.log(`[BLUE DETECTED] ${path.basename(file)}: Icon=${hasBlueIcon}, Btn=${hasBlueBtn}`);
  }
}
