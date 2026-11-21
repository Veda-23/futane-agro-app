const fs = require('fs');
const path = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/.user_uploaded/media_1795237669099_71181cf3.png';
console.log('File exists:', fs.existsSync(path), 'Size:', fs.statSync(path).size);
