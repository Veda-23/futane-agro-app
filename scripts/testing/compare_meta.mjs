import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const fs = require('fs');

// Check dimensions and metadata
console.log('Comparing user reference image and verified screenshot');
const userImgStats = fs.statSync('C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/.user_uploaded/media_1795237669099_71181cf3.png');
const verifiedStats = fs.statSync('C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/toast_heading_visible_verified.png');
console.log('User image bytes:', userImgStats.size);
console.log('Verified toast bytes:', verifiedStats.size);
