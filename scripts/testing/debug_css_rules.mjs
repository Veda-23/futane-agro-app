import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
import http from 'http';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({
      hostname: '127.0.0.1',
      port: 8081,
      path: urlPath,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, res => {
      let respData = '';
      res.on('data', c => respData += c);
      res.on('end', () => {
        try { resolve(JSON.parse(respData)); } catch (e) { resolve(respData); }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function debugCssRules() {
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate(a => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token);
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token);
    document.cookie = 'erp_session_cookie=' + a.token + '; path=/; SameSite=Strict';
  }, auth);

  await page.goto('http://127.0.0.1:4300/dashboard', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    const el = document.querySelector('li[data-tab="transports"]');
    if (el) el.click();
  });
  await page.waitForTimeout(2000);

  const matchedRules = await page.evaluate(() => {
    const el = document.querySelector('app-transports .header-icon-box');
    if (!el) return { error: 'No icon box' };
    const result = [];
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules || [])) {
          if (rule.selectorText && el.matches(rule.selectorText)) {
            result.push({
              sheet: sheet.href || 'inline',
              selector: rule.selectorText,
              cssText: rule.cssText
            });
          }
        }
      } catch (e) {}
    }
    return {
      computedBg: window.getComputedStyle(el).backgroundImage,
      rules: result
    };
  });

  console.log('Matched Rules for Header Icon Box:', JSON.stringify(matchedRules, null, 2));
  await browser.close();
}

debugCssRules().catch(console.error);
