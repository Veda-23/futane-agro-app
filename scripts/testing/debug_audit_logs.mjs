import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
import http from 'http';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request(`http://127.0.0.1:4300${urlPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataStr)
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { resolve({ raw: data }); }
      });
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

(async () => {
  let auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  if (!auth.token && auth.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: auth.username, otp: auth.tempOtp });
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });

  page.on('console', msg => console.log('PAGE LOG:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  page.on('crash', () => console.log('PAGE CRASHED EVENT DETECTED!'));

  await page.goto('http://127.0.0.1:4300');
  await page.evaluate((a) => {
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);
  await page.goto('http://127.0.0.1:4300');
  await page.waitForTimeout(1000);

  for (const t of ['analytics', 'audit-logs', 'settings']) {
    console.log(`\n=== Testing tab: ${t} ===`);
    await page.evaluate((tabId) => {
      const el = document.querySelector(`li[data-tab="${tabId}"]`) || document.querySelector(`[data-tab="${tabId}"]`);
      if (el) el.click();
    }, t);
    await page.waitForTimeout(1500);

    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const body = document.body;
      const hasHorizontalScroll = (doc.scrollWidth > window.innerWidth + 2) || (body.scrollWidth > window.innerWidth + 2);
      const buttons = document.querySelectorAll('button:not([hidden]), .btn:not([hidden])').length;
      return {
        hasHorizontalScroll,
        scrollWidth: Math.max(doc.scrollWidth, body.scrollWidth),
        buttons,
        title: document.querySelector('.header-main-title')?.innerText || document.querySelector('h1')?.innerText || document.querySelector('h2')?.innerText
      };
    });
    console.log(`Tab ${t} result:`, metrics);
  }

  await browser.close();
})();
