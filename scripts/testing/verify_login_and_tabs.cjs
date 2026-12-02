const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log('Fetching login token from backend...');
  const res = await fetch('http://127.0.0.1:8081/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'SUPER_ADMIN', password: 'superadmin123' })
  });
  const authData = await res.json();
  console.log('Login success, user:', authData.username, 'token prefix:', authData.token.substring(0, 20));

  // Pre-seed token into browser context before loading
  await page.addInitScript((data) => {
    sessionStorage.setItem('jwtToken', data.token);
    sessionStorage.setItem('user', JSON.stringify(data));
    localStorage.setItem('jwtToken', data.token);
    localStorage.setItem('user', JSON.stringify(data));
    localStorage.setItem('erp_lang', 'mr');
    sessionStorage.setItem('activeTab', 'dashboard');
    document.cookie = `erp_session_cookie=${data.token}; path=/; SameSite=Strict`;
  }, authData);

  console.log('Navigating to http://127.0.0.1:4300...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2000);

  const title = await page.title();
  console.log('Page title:', title);

  // Check if sidebar or tab is visible
  const tabs = await page.$$eval('[data-tab]', els => els.map(e => e.getAttribute('data-tab')));
  console.log('Found tabs in DOM:', tabs.length, tabs.slice(0, 10));

  const isLoginVisible = await page.$('#username');
  console.log('Is login input still visible?', !!isLoginVisible);

  await browser.close();
})();
