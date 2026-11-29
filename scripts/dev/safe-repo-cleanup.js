const fs = require('fs');
const path = require('path');

console.log('=== SAFE REPO PURGE & PERFORMANCE CLEANUP ===');

let deletedFilesCount = 0;
let deletedBytes = 0;

function removePathSafe(targetPath) {
  if (!fs.existsSync(targetPath)) return;
  try {
    const stat = fs.lstatSync(targetPath);
    if (stat.isDirectory()) {
      const items = fs.readdirSync(targetPath);
      for (const item of items) {
        removePathSafe(path.join(targetPath, item));
      }
      fs.rmdirSync(targetPath);
    } else {
      deletedBytes += stat.size;
      deletedFilesCount++;
      fs.unlinkSync(targetPath);
    }
  } catch (err) {
    // ignore busy file locks
  }
}

// 1. Remove all Chrome test profiles in scripts/testing/chrome_*
const testingDir = 'scripts/testing';
if (fs.existsSync(testingDir)) {
  const dirs = fs.readdirSync(testingDir).filter(f => f.startsWith('chrome_'));
  for (const d of dirs) {
    const fullPath = path.join(testingDir, d);
    console.log(`[Clean] Removing Chrome Profile: ${d}...`);
    removePathSafe(fullPath);
  }
}

// 2. Remove stray test screenshots and audit PNGs
const strayPngs = [
  'current_transports_screen.png',
  'test_shot.png',
  'frontend/production_shot.png'
];

for (const p of strayPngs) {
  if (fs.existsSync(p)) {
    console.log(`[Clean] Removing test screenshot: ${p}`);
    removePathSafe(p);
  }
}

// 3. Remove PNGs and JSON audit logs in scripts/ and scripts/testing/
if (fs.existsSync('scripts')) {
  const scriptFiles = fs.readdirSync('scripts');
  for (const f of scriptFiles) {
    if (f.endsWith('.png') || f === 'db_audit.log') {
      console.log(`[Clean] Removing script test artifact: scripts/${f}`);
      removePathSafe(path.join('scripts', f));
    }
  }
}

if (fs.existsSync('scripts/testing')) {
  const testingFiles = fs.readdirSync('scripts/testing');
  for (const f of testingFiles) {
    if (f.endsWith('.png') || f.endsWith('.json')) {
      console.log(`[Clean] Removing test result: scripts/testing/${f}`);
      removePathSafe(path.join('scripts/testing', f));
    }
  }
}

// 4. Remove benchmark JSON results in scripts/k6/
if (fs.existsSync('scripts/k6')) {
  const k6Files = fs.readdirSync('scripts/k6');
  for (const f of k6Files) {
    if (f.endsWith('.json')) {
      console.log(`[Clean] Removing benchmark log: scripts/k6/${f}`);
      removePathSafe(path.join('scripts/k6', f));
    }
  }
}

// 5. Remove temporary root log files
const rootLogs = ['backend_err.log', 'backend_out.log'];
for (const l of rootLogs) {
  if (fs.existsSync(l)) {
    console.log(`[Clean] Removing root log: ${l}`);
    removePathSafe(l);
  }
}

// 6. Remove temporary scratch files
if (fs.existsSync('scratch')) {
  const scratchFiles = fs.readdirSync('scratch');
  for (const sf of scratchFiles) {
    removePathSafe(path.join('scratch', sf));
  }
  console.log(`[Clean] Cleared scratch directory.`);
}

// 7. Purge Angular disk build caches (reclaimed on next build)
if (fs.existsSync('frontend/.angular/cache')) {
  console.log('[Clean] Purging frontend/.angular/cache...');
  removePathSafe('frontend/.angular/cache');
}
if (fs.existsSync('frontend/node_modules/.cache')) {
  console.log('[Clean] Purging frontend/node_modules/.cache...');
  removePathSafe('frontend/node_modules/.cache');
}

console.log('=============================================');
console.log(`[SUCCESS] Purged ${deletedFilesCount} unnecessary files.`);
console.log(`[SUCCESS] Reclaimed ${(deletedBytes / 1024 / 1024).toFixed(2)} MB of disk space!`);
console.log('=============================================');
