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
  page.on('response', resp => {
    if (resp.url().includes('/api/')) console.log('API:', resp.status(), resp.url());
  });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'commit', timeout: 15000 });
  await page.waitForTimeout(2000);

  const usernameCount = await page.locator('#username').count();
  if (usernameCount > 0) {
    console.log('Triggering UAT fast sign in via DOM click...');
    const clicked = await page.evaluate(() => {
      const pill = document.querySelector('.uat-credential-pill');
      if (pill) {
        pill.click();
        return true;
      }
      return false;
    });
    console.log('UAT pill clicked:', clicked);
    console.log('Waiting for login to complete and dashboard to load...');
    await page.waitForTimeout(8000);
  }

  const html = await page.evaluate(() => document.body.innerHTML.substring(0, 1000));
  console.log('Body HTML preview:', html);

  const domCheck = await page.evaluate(() => {
    return {
      hasAside: !!document.querySelector('aside'),
      asideClass: document.querySelector('aside')?.className,
      hasAppContainer: !!document.querySelector('.app-container'),
      hasAppSidebar: !!document.querySelector('app-sidebar'),
      navItemsCount: document.querySelectorAll('.sidebar li, app-sidebar li, aside li').length,
      navItemsText: Array.from(document.querySelectorAll('.sidebar li, app-sidebar li, aside li')).map(li => li.innerText.trim()).filter(Boolean),
      dataTabs: Array.from(document.querySelectorAll('[data-tab]')).map(el => el.getAttribute('data-tab'))
    };
  });

  console.log('DOM Check Result:', JSON.stringify(domCheck, null, 2));
  await browser.close();
})();
