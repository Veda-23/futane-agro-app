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
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  page.on('console', msg => console.log('LOG:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE_ERROR:', err.message));
  page.on('crash', () => console.log('CRASHED!'));
  page.on('close', () => console.log('PAGE_CLOSED!'));
  page.on('dialog', async d => {
    console.log('DIALOG OPENED:', d.type(), d.message());
    await d.dismiss();
  });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate(a => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  console.log('Navigating directly to /reports ...');
  await page.goto('http://127.0.0.1:4300/reports', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  console.log('Reports page URL:', page.url());

  const screenshotPath = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/audit_tab_20_reports.png';
  await page.screenshot({ path: screenshotPath });
  console.log('Captured audit_tab_20_reports.png!');

  await browser.close();
})();
