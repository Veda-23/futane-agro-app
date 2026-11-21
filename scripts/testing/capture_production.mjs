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

async function capture() {
  console.log('Authenticating...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Logged in as:', auth.username);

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
    sessionStorage.setItem('activeTab', 'production');
    localStorage.setItem('activeTab', 'production');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2500);

  // Click the production tab in sidebar if not already active
  const prodTab = await page.$('[data-tab="production"]');
  if (prodTab) {
    console.log('Clicking production tab in sidebar...');
    await prodTab.click();
    await page.waitForTimeout(2000);
  }

  const outDir = 'C:/Users/Vedant/.gemini/antigravity/brain/44d60365-f276-4857-be61-439f25b45663';
  await page.screenshot({ path: path.join(outDir, 'production_tab_live.png'), fullPage: false });

  const thInfo = await page.evaluate(() => {
    const visibleTable = document.querySelector('app-production table.enterprise-table');
    if (!visibleTable) return [];
    const ths = Array.from(visibleTable.querySelectorAll('thead th'));
    return ths.map(th => {
      const style = window.getComputedStyle(th);
      return {
        text: th.innerText.trim().replace(/\s+/g, ' '),
        className: th.className,
        bg: style.backgroundColor,
        bgImg: style.backgroundImage,
        color: style.color,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        height: style.height,
        borderBottom: style.borderBottom
      };
    });
  });

  console.log('Production TH Elements found:', thInfo.length);
  console.log('Production TH styles:', JSON.stringify(thInfo, null, 2));

  await browser.close();
}

capture().catch(err => {
  console.error(err);
  process.exit(1);
});
