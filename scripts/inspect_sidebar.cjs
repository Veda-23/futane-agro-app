const fs = require('fs');
const html = fs.readFileSync('frontend/src/app/components/layout/sidebar/sidebar.component.html', 'utf8');
const lines = html.split('\n');
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.includes('nav-item') || line.includes('click') || line.includes('activeTab')) {
    console.log(`Line ${i+1}: ${line.trim()}`);
  }
}
