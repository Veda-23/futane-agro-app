const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', msg => console.log('BROWSER_LOG:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('BROWSER_ERR:', err.message));
  page.on('response', resp => {
    if (resp.url().includes('/api/')) {
      console.log('API_RESP:', resp.status(), resp.url());
    }
  });

  console.log('Navigating...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'commit', timeout: 10000 });
  await page.waitForTimeout(2000);

  console.log('Current URL:', page.url());
  const usernameCount = await page.locator('#username').count();
  console.log('Username field count:', usernameCount);

  if (usernameCount > 0) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    console.log('Clicking login...');
    await page.click('button.cta-primary-btn');
    console.log('Clicked login, waiting 15 seconds...');
    await page.waitForTimeout(15000);
    console.log('Post-login URL:', page.url());
    const check = await page.evaluate(() => {
      const sb = document.querySelector('.sidebar');
      const tabs = Array.from(document.querySelectorAll('.sidebar li[data-tab]')).map(el => el.getAttribute('data-tab'));
      return { hasSidebar: !!sb, tabs };
    });
    console.log('Sidebar check:', JSON.stringify(check));

    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/debug_post_login.png' });
    console.log('Saved debug_post_login.png');
  } else {
    console.log('Already logged in or different view.');
    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/debug_post_login.png' });
  }

  await browser.close();
})();
