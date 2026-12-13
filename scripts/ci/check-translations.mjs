#!/usr/bin/env node
/**
 * CI Translation Gate (Part 8):
 * Verifies Marathi (mr) and Hindi (hi) keys exist for all English (en) keys
 * added in the current PR/diff (or all keys when --strict-all is passed).
 */
import fs from 'fs';
import { execSync } from 'child_process';

const file = 'frontend/src/app/translate.service.ts';
const src = fs.readFileSync(file, 'utf8');
const strictAll = process.argv.includes('--strict-all');

function extractSection(lang) {
  const re = new RegExp(`\\b${lang}:\\s*\\{([\\s\\S]*?)\\n\\s*\\},?\\s*(?:\\n\\s*(?:mr|hi):|\\n\\};)`, 'm');
  const m = src.match(re);
  if (!m) return new Set();
  const keys = new Set();
  for (const line of m[1].split(/\r?\n/)) {
    const km = line.match(/^\s*['"]([^'"]+)['"]\s*:/);
    if (km) keys.add(km[1]);
  }
  return keys;
}

const en = extractSection('en');
const mr = extractSection('mr');
const hi = extractSection('hi');

let addedEnKeys = new Set();
if (!strictAll) {
  try {
    const diff = execSync(`git diff -U0 HEAD -- ${file}`, { encoding: 'utf8' });
    for (const line of diff.split(/\r?\n/)) {
      if (line.startsWith('+') && !line.startsWith('+++')) {
        const km = line.slice(1).match(/^\s*['"]([^'"]+)['"]\s*:/);
        if (km && en.has(km[1])) addedEnKeys.add(km[1]);
      }
    }
  } catch {}
}

const keysToCheck = strictAll ? [...en] : [...addedEnKeys];
const missingMr = keysToCheck.filter((k) => !mr.has(k));
const missingHi = keysToCheck.filter((k) => !hi.has(k));

console.log(`[I18N-GATE] Total keys: en=${en.size}, mr=${mr.size}, hi=${hi.size}`);
console.log(`[I18N-GATE] Checked ${keysToCheck.length} key(s) (mode=${strictAll ? 'strict-all' : 'pr-added'})`);

if (missingMr.length || missingHi.length) {
  if (missingMr.length) console.error('[I18N-GATE] Missing Marathi (mr) keys:', missingMr);
  if (missingHi.length) console.error('[I18N-GATE] Missing Hindi (hi) keys:', missingHi);
  process.exit(1);
}
console.log('[I18N-GATE] PASS: Zero missing Marathi/Hindi keys.');
