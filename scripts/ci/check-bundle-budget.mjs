#!/usr/bin/env node
/**
 * CI Bundle Size Budget Gate (Part 8):
 * Measures built initial JS/CSS assets in frontend/dist/frontend/browser against ci/quality-budgets.json.
 */
import fs from 'fs';
import path from 'path';

const budgets = JSON.parse(fs.readFileSync('ci/quality-budgets.json', 'utf8'));
const distDir = 'frontend/dist/frontend/browser';
if (!fs.existsSync(distDir)) {
  console.error(`[BUNDLE-GATE] Missing build output at ${distDir}. Run npm run build:uat first.`);
  process.exit(1);
}

const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const initialRefs = new Set();
for (const m of indexHtml.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) {
  initialRefs.add(m[1].replace(/^\//, ''));
}

let totalBytes = 0;
for (const f of initialRefs) {
  const full = path.join(distDir, f);
  if (fs.existsSync(full)) {
    totalBytes += fs.statSync(full).size;
  }
}

const totalMb = Math.round((totalBytes / (1024 * 1024)) * 100) / 100;
const maxBytes = budgets.bundle.maxInitialRawBytes;
console.log(`[BUNDLE-GATE] Initial bundle raw size: ${totalBytes} bytes (${totalMb} MB) | Budget: ${maxBytes} bytes (${budgets.bundle.maxInitialRawMb} MB)`);

if (totalBytes > maxBytes) {
  console.error(`[BUNDLE-GATE] FAILED: Initial bundle exceeds budget by ${totalBytes - maxBytes} bytes.`);
  process.exit(1);
}
console.log('[BUNDLE-GATE] PASS.');
