const fs = require('fs');
const code = fs.readFileSync('frontend/dist/frontend/browser/chunk-KNKGQEZJ.js', 'utf8');
const idx = code.indexOf('futane-toast-heading');
console.log(code.substring(idx - 1600, idx - 600));
