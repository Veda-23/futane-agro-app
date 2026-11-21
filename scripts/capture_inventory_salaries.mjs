import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../frontend/node_modules/playwright');
const http = require('http');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request('http://127.0.0.1:4300' + urlPath, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataStr)
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

async function captureTab(auth, index, tabName) {
  console.log(`\nCapturing Tab [${index}/23]: [${tabName}]...`);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token);
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token);
    document.cookie = 'erp_session_cookie=' + a.token + '; path=/; SameSite=Strict';
  }, auth);

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1800);

  // Clean modals
  await page.evaluate(() => {
    const swal = document.querySelector('.swal2-container');
    if (swal) swal.remove();
  });

  const selector = `li[data-tab="${tabName}"]`;
  await page.locator(selector).scrollIntoViewIfNeeded();
  await page.click(selector);
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    const swal = document.querySelector('.swal2-container');
    if (swal) swal.remove();
  });

  const metrics = await page.evaluate(() => {
    const primaryTable = document.querySelector('table');
    let tableInfo = { hasTable: false, headersCount: 0, rowsCount: 0, sampleHeader: null };
    if (primaryTable) {
      const ths = Array.from(primaryTable.querySelectorAll('thead th'));
      const rows = primaryTable.querySelectorAll('tbody tr').length;
      const sampleTh = ths[ths.length - 1] || ths[0];
      const style = sampleTh ? window.getComputedStyle(sampleTh) : null;
      tableInfo = {
        hasTable: true,
        headersCount: ths.length,
        rowsCount: rows,
        sampleHeader: style ? { bg: style.backgroundColor, height: style.height } : null
      };
    }
    const headerButtons = Array.from(document.querySelectorAll('button')).filter(btn => {
      const txt = btn.innerText.toLowerCase();
      return (txt.includes('add') || txt.includes('create') || txt.includes('export') || txt.includes('columns') || txt.includes('filter')) && btn.offsetParent !== null;
    }).map(b => b.innerText.trim().replace(/\s+/g, ' '));

    return { tableInfo, headerButtons };
  });

  console.log('  • Metrics:', JSON.stringify(metrics));

  const shotFilename = `deep_tab_${String(index).padStart(2, '0')}_${tabName}.png`;
  const shotPath = path.join(ARTIFACT_DIR, shotFilename);
  await page.screenshot({ path: shotPath });
  console.log(`  ✓ Saved: ${shotFilename}`);

  await browser.close();
}

async function run() {
  const l1 = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const auth = l1.token ? l1 : await httpPost('/api/users/login/verify', { username: l1.username, otp: l1.tempOtp });

  await captureTab(auth, 4, 'inventory');
  await new Promise(r => setTimeout(r, 1500));
  await captureTab(auth, 18, 'salaries');
  console.log('Finished capturing inventory & salaries!');
}

run().catch(console.error);
