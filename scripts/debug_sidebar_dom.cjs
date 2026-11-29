const fs = require('fs');
const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);

  const userField = page.locator('#username');
  if (await userField.count() > 0) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForTimeout(1200);
  }

  const navItems = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('.sidebar li, .sidebar button, .sidebar a, .sidebar [class*="nav"]'));
    return items.map(el => ({
      tag: el.tagName,
      class: el.className,
      text: el.innerText.trim().replace(/\s+/g, ' ')
    })).filter(i => i.text.length > 0 && i.text.length < 30);
  });

  console.log('Sidebar items:', navItems.slice(0, 25));
  await browser.close();
})();
