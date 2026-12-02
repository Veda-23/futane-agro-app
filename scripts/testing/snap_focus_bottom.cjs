const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/2557b935-b931-43d0-8dde-23906e583f59';

(async () => {
  const browser = await playwright.chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1500);

  const userField = await page.$('#username');
  if (userField) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 30000 });
    await page.waitForTimeout(1500);
  }

  const tabs = ['production', 'vendors', 'sales', 'dispatch', 'raw-materials'];
  for (const tab of tabs) {
    const tabBtn = page.locator(`[data-tab="${tab}"]`).first();
    if (await tabBtn.count()) {
      await tabBtn.click({ force: true });
      await page.waitForTimeout(1000);
      
      // Capture element screenshot of the bottom area or scroll to bottom
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(500);

      // Find the table container and footer
      const footer = page.locator('.erp-table-footer, .table-pagination, .table-pagination-footer').first();
      if (await footer.count()) {
        const box = await footer.boundingBox();
        if (box) {
          await page.screenshot({
            path: path.join(ARTIFACT_DIR, `focus_bottom_${tab}.png`),
            clip: {
              x: 0,
              y: Math.max(0, box.y - 120),
              width: 1440,
              height: Math.min(300, 900 - Math.max(0, box.y - 120))
            }
          });
          console.log(`Captured focus bottom for ${tab}`);
        }
      }
    }
  }

  await browser.close();
})();
