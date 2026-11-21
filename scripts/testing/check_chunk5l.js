const fs = require('fs');
const content = fs.readFileSync('frontend/dist/frontend/browser/chunk-5LNVWMUV.js', 'utf8');
console.log('Size:', content.length);
console.log('Has 0B47D4:', content.includes('#0B47D4'));
console.log('Has 0066FF:', content.includes('#0066FF'));
console.log('Has 065F46:', content.includes('#065F46'));
