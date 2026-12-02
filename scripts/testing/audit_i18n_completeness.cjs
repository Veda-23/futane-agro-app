const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const TRANSLATE_FILE = path.join(ROOT, 'frontend/src/app/translate.service.ts');

// 1. Extract keys from translate.service.ts
const translateContent = fs.readFileSync(TRANSLATE_FILE, 'utf8');

function extractLanguageKeys(content, lang) {
  const keys = new Map();
  // Match lang: { ... }
  const regex = new RegExp(`${lang}:\\s*\\{([\\s\\S]*?)\\n\\s*\\},`, 'm');
  const match = content.match(regex);
  if (!match) return keys;

  const body = match[1];
  const lines = body.split('\n');
  lines.forEach((line, idx) => {
    const keyMatch = line.match(/^\s*['"]([^'"]+)['"]\s*:\s*['"](.*)['"]\s*,?/);
    if (keyMatch) {
      keys.set(keyMatch[1], { val: keyMatch[2], line: idx + 1 });
    }
  });
  return keys;
}

const enKeys = extractLanguageKeys(translateContent, 'en');
const mrKeys = extractLanguageKeys(translateContent, 'mr');
const hiKeys = extractLanguageKeys(translateContent, 'hi');

console.log(`Extracted keys: EN=${enKeys.size}, MR=${mrKeys.size}, HI=${hiKeys.size}`);

// Keys in EN missing in MR or HI
const missingInMr = [];
const missingInHi = [];
for (const [key, info] of enKeys) {
  if (!mrKeys.has(key)) missingInMr.push(key);
  if (!hiKeys.has(key)) missingInHi.push(key);
}

// Keys in MR/HI missing in EN
const extraInMr = [];
for (const [key] of mrKeys) {
  if (!enKeys.has(key)) extraInMr.push(key);
}
const extraInHi = [];
for (const [key] of hiKeys) {
  if (!enKeys.has(key)) extraInHi.push(key);
}

// 2. Scan all HTML templates for translate pipe usage and hardcoded strings
function getFiles(dir, ext, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) {
      if (!full.includes('node_modules') && !full.includes('.git') && !full.includes('dist')) {
        getFiles(full, ext, fileList);
      }
    } else if (f.endsWith(ext)) {
      fileList.push(full);
    }
  }
  return fileList;
}

const htmlFiles = getFiles(path.join(ROOT, 'frontend/src/app'), '.html');
const missingKeysUsedInTemplates = [];
const hardcodedHtmlStrings = [];

htmlFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');
  const relFile = path.relative(ROOT, file).replace(/\\/g, '/');

  // Check translate pipe calls: 'key' | translate
  const pipeRegex = /['"]([a-zA-Z0-9_.-]+)['"]\s*\|\s*translate/g;
  let match;
  while ((match = pipeRegex.exec(content)) !== null) {
    const key = match[1];
    if (!enKeys.has(key)) {
      const lineNo = content.substring(0, match.index).split('\n').length;
      missingKeysUsedInTemplates.push({ file: relFile, line: lineNo, key });
    }
  }

  // Check common hardcoded UI tags: buttons, headers, labels without {{ or | translate
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('<!--') || trimmed.startsWith('*') || !trimmed) return;

    // Hardcoded button text: <button ...>Some Text</button> (not containing {{ and not containing | translate)
    const btnMatch = trimmed.match(/<button[^>]*>([^<>{}]*[a-zA-Z]{3,}[^<>{}]*)<\/button>/);
    if (btnMatch && !btnMatch[1].includes('| translate') && !btnMatch[1].includes('{{')) {
      const text = btnMatch[1].replace(/<[^>]+>/g, '').trim();
      if (text && text.length > 2 && !/^[\d\s\W]+$/.test(text)) {
        hardcodedHtmlStrings.push({ file: relFile, line: idx + 1, type: 'button', text });
      }
    }

    // Hardcoded placeholder: placeholder="Some English"
    const phMatch = trimmed.match(/placeholder=["']([^"'{}]+)["']/);
    if (phMatch && !phMatch[1].includes('{{') && phMatch[1].trim().length > 3) {
      hardcodedHtmlStrings.push({ file: relFile, line: idx + 1, type: 'placeholder', text: phMatch[1].trim() });
    }

    // Hardcoded title attr: title="Some English"
    const titleMatch = trimmed.match(/\btitle=["']([^"'{}]+)["']/);
    if (titleMatch && !titleMatch[1].includes('{{') && titleMatch[1].trim().length > 3 && !titleMatch[1].startsWith('#')) {
      hardcodedHtmlStrings.push({ file: relFile, line: idx + 1, type: 'title', text: titleMatch[1].trim() });
    }
  });
});

// 3. Scan TypeScript files for SweetAlert & Toast hardcoded strings
const tsFiles = getFiles(path.join(ROOT, 'frontend/src/app'), '.ts');
const hardcodedTsMessages = [];

tsFiles.forEach(file => {
  if (file.endsWith('.spec.ts') || file.includes('translate.service.ts')) return;
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');
  const relFile = path.relative(ROOT, file).replace(/\\/g, '/');

  lines.forEach((line, idx) => {
    // Swal.fire({ title: '...', text: '...' })
    if (line.includes('Swal.fire') || line.includes('swal') || line.includes('toast') || line.includes('showSuccess') || line.includes('showError')) {
      const strMatch = line.match(/['"`]([A-Z][a-zA-Z0-9\s.,!?:;'-]{5,})['"`]/);
      if (strMatch && !strMatch[1].includes('translate') && !strMatch[1].includes('http')) {
        hardcodedTsMessages.push({ file: relFile, line: idx + 1, text: strMatch[1].trim() });
      }
    }
  });
});

// 4. Output Summary
const report = {
  keyCounts: { en: enKeys.size, mr: mrKeys.size, hi: hiKeys.size },
  missingInMrCount: missingInMr.length,
  missingInMr,
  missingInHiCount: missingInHi.length,
  missingInHi,
  missingKeysUsedInTemplatesCount: missingKeysUsedInTemplates.length,
  missingKeysUsedInTemplates,
  hardcodedHtmlStringsCount: hardcodedHtmlStrings.length,
  hardcodedHtmlStringsSample: hardcodedHtmlStrings.slice(0, 50),
  hardcodedTsMessagesCount: hardcodedTsMessages.length,
  hardcodedTsMessagesSample: hardcodedTsMessages.slice(0, 50)
};

fs.writeFileSync(path.join(ROOT, 'scripts/testing/i18n_audit_result.json'), JSON.stringify(report, null, 2));

console.log('\n=== I18N AUDIT SUMMARY ===');
console.log(`Keys in EN: ${enKeys.size}`);
console.log(`Keys in MR: ${mrKeys.size}`);
console.log(`Keys in HI: ${hiKeys.size}`);
console.log(`Missing in MR: ${missingInMr.length}`);
console.log(`Missing in HI: ${missingInHi.length}`);
console.log(`Missing keys referenced in templates: ${missingKeysUsedInTemplates.length}`);
console.log(`Hardcoded HTML strings detected: ${hardcodedHtmlStrings.length}`);
console.log(`Hardcoded TS toast/alert strings detected: ${hardcodedTsMessages.length}`);
