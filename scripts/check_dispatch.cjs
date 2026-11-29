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
  await page.waitForTimeout(600);

  const userField = page.locator('#username');
  if (await userField.count() > 0) {
    console.log('Logging in...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('button.cta-primary-btn');
    await page.waitForSelector('li[data-tab="dispatch"]', { timeout: 35000 });
    console.log('Logged in successfully!');
  }

  await page.click('li[data-tab="dispatch"]');
  await page.waitForTimeout(1500);

  // Check what buttons exist in app-dispatch
  const dispatchButtons = await page.evaluate(() => {
    const list = [];
    document.querySelectorAll('app-dispatch button').forEach(b => {
      list.push({ text: b.textContent.trim(), cls: b.className, title: b.title, tag: b.tagName });
    });
    return list;
  });
  console.log('Dispatch buttons:', JSON.stringify(dispatchButtons, null, 2));

  // Check rows count in app-dispatch
  const rowsCount = await page.locator('app-dispatch tbody tr').count();
  console.log('Dispatch rows count:', rowsCount);

  // Print first row HTML if any
  const firstRow = await page.evaluate(() => {
    const tr = document.querySelector('app-dispatch tbody tr');
    return tr ? tr.outerHTML : 'NO_ROW';
  });
  console.log('Dispatch first row HTML:', firstRow);

  await browser.close();
})();
