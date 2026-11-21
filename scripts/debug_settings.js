const { chromium } = require('../frontend/node_modules/playwright');
const http = require('http');

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request('http://127.0.0.1:4300' + urlPath, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(dataStr) }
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

(async () => {
  const l1 = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Login token:', !!l1.token);
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  
  browser.on('disconnected', () => console.log('BROWSER DISCONNECTED!'));
  page.on('console', msg => console.log('BROWSER_LOG:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE_ERROR:', err.message));
  page.on('crash', () => console.log('PAGE CRASHED!'));
  page.on('close', () => console.log('PAGE CLOSED!'));
  page.on('dialog', async d => {
    console.log('DIALOG:', d.type(), d.message());
    await d.dismiss();
  });
  page.on('framenavigated', f => console.log('NAVIGATED:', f.url()));

  await page.goto('http://127.0.0.1:4300');
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token);
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token);
    document.cookie = 'erp_session_cookie=' + a.token + '; path=/; SameSite=Strict';
  }, l1);

  await page.goto('http://127.0.0.1:4300');
  await page.waitForTimeout(2000);
  console.log('Sidebar count:', await page.locator('.sidebar').count());
  console.log('Settings tab count:', await page.locator('li[data-tab="settings"]').count());
  await page.click('li[data-tab="settings"]');
  console.log('Clicked settings tab! Waiting 3s...');
  await page.waitForTimeout(3000);
  console.log('Settings content loaded! Cards count:', await page.locator('.industry-template-card').count());
  await browser.close();
  console.log('Success!');
})().catch(console.error);
