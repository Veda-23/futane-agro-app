const fs = require('fs');
const path = require('path');

const filePath = path.resolve('frontend/src/app/app.component.html');
let content = fs.readFileSync(filePath, 'utf8');

// Replace "@defer (when ; prefetch on idle) {\n        @if (CONDITION) {" with:
// "@defer (when CONDITION; prefetch on idle) {"
const regex = /@defer\s*\(\s*when\s*;\s*prefetch on idle\s*\)\s*\{\s*\n\s*@if\s*\(([^)]+)\)\s*\{/g;

let count = 0;
content = content.replace(regex, (match, condition) => {
  count++;
  return `@defer (when ${condition.trim()}; prefetch on idle) {`;
});

// Also remove the extra closing brace for @if
// For each of these components, there is a corresponding closing:
// "        }\n      }"
// We want to reduce it to:
// "      }"
const closeRegex = /([ \t]*)<\/app-[a-z0-9-]+>\s*\n[ \t]*\}\s*\n[ \t]*\}/g;
content = content.replace(closeRegex, (match, indent) => {
  return `${match.split('</app-')[0]}</app-${match.split('</app-')[1].split('>')[0]}>\n${indent}}`;
});

fs.writeFileSync(filePath, content, 'utf8');
console.log(`Replaced ${count} defer/if blocks cleanly in app.component.html`);
