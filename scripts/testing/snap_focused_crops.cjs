const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/2557b935-b931-43d0-8dde-23906e583f59';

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

  const tabs = ['vendors', 'sales', 'dispatch'];
  for (const tab of tabs) {
    try {
      const tabBtn = page.locator(`[data-tab="${tab}"]`).first();
      if (await tabBtn.count()) {
        await tabBtn.click({ force: true });
        await page.waitForTimeout(1000);

        // 1. Actions column screenshot
        const thActions = page.locator('th.th-actions, th.actions-col, th.col-actions, th.table-action-col, th:last-child').first();
        if (await thActions.count()) {
          const headerBox = await thActions.boundingBox();
          if (headerBox) {
            await page.screenshot({
              path: path.join(ARTIFACT_DIR, `snap_actions_column_${tab}.png`),
              clip: {
                x: Math.max(0, headerBox.x - 20),
                y: Math.max(0, headerBox.y - 10),
                width: Math.min(1440 - Math.max(0, headerBox.x - 20), headerBox.width + 40),
                height: 380
              }
            });
            console.log(`Saved actions column crop for ${tab}`);
          }
        }

        // 2. Bottom table + pagination card screenshot
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(400);

        const footer = page.locator('.erp-table-footer').first();
        if (await footer.count()) {
          const footerBox = await footer.boundingBox();
          if (footerBox) {
            await page.screenshot({
              path: path.join(ARTIFACT_DIR, `snap_clean_bottom_card_${tab}.png`),
              clip: {
                x: 0,
                y: Math.max(0, footerBox.y - 110),
                width: 1440,
                height: Math.min(220, 900 - Math.max(0, footerBox.y - 110))
              }
            });
            console.log(`Saved clean bottom card crop for ${tab}`);
          }
        }
      }
    } catch (err) {
      console.error(`Error in tab ${tab}:`, err.message);
    }
  }

  await browser.close();
})();
