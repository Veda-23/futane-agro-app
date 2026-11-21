const fs = require('fs');
const files = fs.readdirSync('frontend/dist/frontend/browser');
console.log('Count:', files.length);
console.log('Sample:', files.slice(0, 20));
