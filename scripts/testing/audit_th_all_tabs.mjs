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

async function auditTabs() {
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  const tabsToCheck = [
    'production',
    'inventory',
    'invoices',
    'sales',
    'dispatch',
    'parties',
    'vendors',
    'employees',
    'expenses',
    'bank',
    'raw-materials',
    'machines',
    'reports',
    'audit-logs'
  ];

  const results = {};

  for (const tab of tabsToCheck) {
    const btn = await page.$(`[data-tab="${tab}"]`);
    if (btn) {
      await btn.click();
      await page.waitForTimeout(1000);
    }
    const thSample = await page.evaluate(() => {
      const th = document.querySelector('table:not(.dossier-table) thead th');
      if (!th) return null;
      const s = window.getComputedStyle(th);
      return {
        text: th.innerText.trim(),
        bg: s.backgroundColor,
        bgImg: s.backgroundImage,
        color: s.color,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        height: s.height,
        borderBottom: s.borderBottom
      };
    });
    results[tab] = thSample;
  }

  console.log('AUDIT RESULTS:\n', JSON.stringify(results, null, 2));
  await browser.close();
}

auditTabs().catch(console.error);

