import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request(`http://127.0.0.1:4300${urlPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataStr)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ raw: data });
        }
      });
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

async function verifyAllTabs() {
  console.log('1. Authenticating...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Logged in as:', auth.username);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  // Initial seed
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate((a) => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  const outDir = 'C:/Users/Vedant/.gemini/antigravity/brain/44d60365-f276-4857-be61-439f25b45663';

  const testTabs = [
    { id: 'production', name: 'Production', selector: 'table.enterprise-table, table' },
    { id: 'invoices', name: 'Invoices', selector: 'table.enterprise-table, table' },
    { id: 'sales', name: 'Sales', selector: 'table.enterprise-table, table' },
    { id: 'inventory', name: 'Inventory', selector: 'table.enterprise-table, table' },
    { id: 'dispatch', name: 'Dispatch', selector: 'table.enterprise-table, table' },
    { id: 'bank', name: 'Bank Ledger', selector: 'table.enterprise-table, table' },
    { id: 'parties', name: 'Parties', selector: 'table.enterprise-table, table' },
    { id: 'audit-logs', name: 'Audit Logs', selector: 'table.enterprise-table, table' }
  ];

  const results = [];

  for (const t of testTabs) {
    console.log(`Auditing ${t.name}...`);
    await page.evaluate((tabId) => {
      sessionStorage.setItem('activeTab', tabId);
    }, t.id);

    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    const thData = await page.evaluate(() => {
      const allThs = Array.from(document.querySelectorAll('table thead th'));
      if (allThs.length === 0) return null;

      const firstNamedTh = allThs.find(th => th.innerText.trim().length > 1) || allThs[0];
      const s = window.getComputedStyle(firstNamedTh);

      return {
        columnCount: allThs.length,
        sampleColumn: firstNamedTh.innerText.trim().replace(/\s+/g, ' '),
        background: s.backgroundImage || s.backgroundColor,
        backgroundColor: s.backgroundColor,
        color: s.color,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        height: s.height,
        borderBottom: s.borderBottom,
        letterSpacing: s.letterSpacing,
        textTransform: s.textTransform
      };
    });

    const shotFile = `verified_${t.id}_header.png`;
    await page.screenshot({ path: path.join(outDir, shotFile), fullPage: false });

    results.push({
      tab: t.name,
      id: t.id,
      screenshot: shotFile,
      metrics: thData
    });
  }

  // Also test dark theme parity
  console.log('Testing Dark Mode Theme Parity on Production...');
  await page.evaluate((tabId) => {
    sessionStorage.setItem('activeTab', tabId);
    document.body.classList.add('dark-theme');
    document.documentElement.setAttribute('data-theme', 'dark');
  }, 'production');

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    document.body.classList.add('dark-theme');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await page.waitForTimeout(500);

  const darkMetrics = await page.evaluate(() => {
    const th = document.querySelector('table thead th:not(.col-th-checkbox)');
    if (!th) return null;
    const s = window.getComputedStyle(th);
    return {
      sampleColumn: th.innerText.trim().replace(/\s+/g, ' '),
      background: s.backgroundImage || s.backgroundColor,
      backgroundColor: s.backgroundColor,
      color: s.color,
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
      height: s.height,
      borderBottom: s.borderBottom
    };
  });

  const darkShot = 'verified_production_dark_mode_header.png';
  await page.screenshot({ path: path.join(outDir, darkShot), fullPage: false });

  console.log('\n=============================================');
  console.log('ALL TABS AUDIT RESULTS:');
  console.log('=============================================');
  console.log(JSON.stringify(results, null, 2));

  console.log('\nDARK MODE AUDIT:');
  console.log(JSON.stringify(darkMetrics, null, 2));

  await browser.close();
}

verifyAllTabs().catch(err => {
  console.error(err);
  process.exit(1);
});
