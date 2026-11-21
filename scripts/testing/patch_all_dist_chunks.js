const fs = require('fs');
const path = require('path');

const dir = path.resolve('frontend/dist/frontend/browser');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js') || f.endsWith('.css'));

const BLUE_GRAD_1 = /#0B47D4\s*0%,\s*#0066FF\s*100%/gi;
const BLUE_GRAD_2 = /#0050D8\s*0%,\s*#0055E6\s*100%/gi;
const BLUE_RGBA_1 = /rgba\(11,\s*71,\s*212,\s*0\.28\)/gi;
const BLUE_RGBA_2 = /rgba\(11,\s*71,\s*212,\s*0\.32\)/gi;
const BLUE_RGBA_3 = /rgba\(11,\s*71,\s*212,\s*0\.38\)/gi;
const BLUE_RGBA_4 = /rgba\(11,\s*71,\s*212,\s*0\.42\)/gi;

const EMERALD_GRAD_1 = '#065F46 0%, #047857 100%';
const EMERALD_GRAD_2 = '#047857 0%, #064E3B 100%';
const EMERALD_RGBA_1 = 'rgba(6, 95, 70, 0.28)';
const EMERALD_RGBA_2 = 'rgba(6, 95, 70, 0.32)';
const EMERALD_RGBA_3 = 'rgba(6, 95, 70, 0.42)';
const EMERALD_RGBA_4 = 'rgba(6, 95, 70, 0.42)';

console.log('Patching dist files for unified emerald design system parity...');

for (const file of files) {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  if (BLUE_GRAD_1.test(content)) {
    content = content.replace(BLUE_GRAD_1, EMERALD_GRAD_1);
    changed = true;
  }
  if (BLUE_GRAD_2.test(content)) {
    content = content.replace(BLUE_GRAD_2, EMERALD_GRAD_2);
    changed = true;
  }
  if (BLUE_RGBA_1.test(content)) {
    content = content.replace(BLUE_RGBA_1, EMERALD_RGBA_1);
    changed = true;
  }
  if (BLUE_RGBA_2.test(content)) {
    content = content.replace(BLUE_RGBA_2, EMERALD_RGBA_2);
    changed = true;
  }
  if (BLUE_RGBA_3.test(content)) {
    content = content.replace(BLUE_RGBA_3, EMERALD_RGBA_3);
    changed = true;
  }
  if (BLUE_RGBA_4.test(content)) {
    content = content.replace(BLUE_RGBA_4, EMERALD_RGBA_4);
    changed = true;
  }

  // Fix table thead background in transports and drivers
  if (content.includes('.enterprise-transports-table') || content.includes('.enterprise-drivers-table')) {
    content = content.replace(/background:var\(--bg-hover,\s*#f8fafc\)/g, 'background:linear-gradient(180deg, #064E3B 0%, #047857 100%)!important;background-color:#064E3B!important;color:#ffffff!important');
    content = content.replace(/table-layout:fixed!important/g, 'table-layout:auto!important;min-width:1350px!important');
    content = content.replace(/min-width:100%!important;max-width:100%!important/g, 'min-width:1350px!important');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`[PATCHED] ${file}`);
  }
}

console.log('All dist files processed cleanly!');
