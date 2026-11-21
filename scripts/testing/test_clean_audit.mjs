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

async function run() {
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Login OK:', auth.username);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

  // Init script ensures user is authenticated before Angular loads!
  await context.addInitScript((a) => {
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('activeTab', 'production');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  const page = await context.newPage();
  console.log('Navigating to Production tab...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);

  const outDir = 'C:/Users/Vedant/.gemini/antigravity/brain/44d60365-f276-4857-be61-439f25b45663';

  // Check table header styles on Production
  const prodThs = await page.$$eval('table thead th', els => els.map(el => {
    const s = window.getComputedStyle(el);
    return {
      text: el.innerText.trim().replace(/\s+/g, ' '),
      className: el.className,
      bgImg: s.backgroundImage,
      bgColor: s.backgroundColor,
      color: s.color,
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
      height: s.height,
      borderBottom: s.borderBottom
    };
  }));

  console.log('Production TH count:', prodThs.length);
  console.log('Production TH sample (first 4):', JSON.stringify(prodThs.slice(0, 4), null, 2));

  await page.screenshot({ path: path.join(outDir, 'production_tab_new_design_verified.png'), fullPage: false });
  console.log('Saved production_tab_new_design_verified.png');

  // Now audit 4 other tabs by clicking their nav items
  const tabsToTest = [
    { id: 'invoices', name: 'Invoices' },
    { id: 'sales', name: 'Sales' },
    { id: 'inventory', name: 'Inventory' },
    { id: 'dispatch', name: 'Dispatch' }
  ];

  const results = [];
  for (const t of tabsToTest) {
    const btn = await page.$(`[data-tab="${t.id}"]`);
    if (btn) {
      console.log(`Clicking ${t.name}...`);
      await btn.click();
      await page.waitForTimeout(1500);
      const ths = await page.$$eval('table thead th', els => els.map(el => {
        const s = window.getComputedStyle(el);
        return {
          text: el.innerText.trim().replace(/\s+/g, ' '),
          bgImg: s.backgroundImage,
          bgColor: s.backgroundColor,
          color: s.color,
          fontSize: s.fontSize,
          fontWeight: s.fontWeight,
          height: s.height,
          borderBottom: s.borderBottom
        };
      }));

      const namedTh = ths.find(x => x.text.length > 0) || ths[0];
      results.push({ tab: t.name, sample: namedTh });
      await page.screenshot({ path: path.join(outDir, `${t.id}_tab_new_design_verified.png`), fullPage: false });
    }
  }

  console.log('OTHER TABS AUDIT:\n', JSON.stringify(results, null, 2));
  await browser.close();
}

run().catch(console.error);
