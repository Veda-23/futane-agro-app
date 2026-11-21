const fs = require('fs');
const path = 'frontend/dist/frontend/browser/chunk-QCR3BGI4.js';
let content = fs.readFileSync(path, 'utf8');
console.log('Size of chunk-QCR3BGI4.js:', content.length);

const occurrences = (content.match(/#0B47D4/gi) || []).length;
console.log('Number of #0B47D4 occurrences:', occurrences);
const occurrences2 = (content.match(/#0066FF/gi) || []).length;
console.log('Number of #0066FF occurrences:', occurrences2);

// Check if enterprise-transports-table thead is in chunk
const idx = content.indexOf('.enterprise-transports-table');
console.log('Index of enterprise-transports-table:', idx);
if (idx !== -1) {
  console.log(content.substring(idx, idx + 400));
}
