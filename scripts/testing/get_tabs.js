const fs = require('fs');
const html = fs.readFileSync('frontend/src/app/components/layout/sidebar/sidebar.component.html', 'utf8');
const regex = /switchTab\('([^']+)'\)/g;
let match;
const tabs = [];
while ((match = regex.exec(html)) !== null) {
  tabs.push(match[1]);
}
console.log('Total tabs found:', tabs.length);
console.log('Unique tabs:', JSON.stringify([...new Set(tabs)], null, 2));
