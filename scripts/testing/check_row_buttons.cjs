const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1000);
  const userField = await page.$('#username');
  if (userField) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 30000 });
    await page.waitForTimeout(1000);
  }

  const tabs = ['production', 'vendors', 'sales', 'dispatch', 'raw-materials'];
  for (const tab of tabs) {
    const tabBtn = page.locator(`[data-tab="${tab}"]`).first();
    if (await tabBtn.count()) {
      await tabBtn.click({ force: true });
      await page.waitForTimeout(1000);
      const res = await page.evaluate(() => {
        const rowBtns = Array.from(document.querySelectorAll('table tbody tr:first-child td.td-actions button, table tbody tr:first-child td.col-actions button, table tbody tr:first-child td.cell-actions button'));
        return rowBtns.map(b => ({
          cls: b.className,
          w: window.getComputedStyle(b).width,
          h: window.getComputedStyle(b).height,
          bg: window.getComputedStyle(b).backgroundColor,
          color: window.getComputedStyle(b).color
        }));
      });
      console.log(`${tab}:`, res);
    }
  }

  await browser.close();
})();
