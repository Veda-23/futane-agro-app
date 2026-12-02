const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/2557b935-b931-43d0-8dde-23906e583f59';

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log('1. Opening http://127.0.0.1:4300 on Google Chrome...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1500);

  const userField = await page.$('#username');
  if (userField) {
    console.log('2. Logging in as SUPER_ADMIN...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 30000 });
    await page.waitForTimeout(1500);
  }

  const tabs = ['production', 'vendors', 'sales', 'dispatch', 'invoices'];
  for (const tab of tabs) {
    console.log(`Navigating to tab: ${tab}...`);
    const tabBtn = page.locator(`[data-tab="${tab}"]`).first();
    if (await tabBtn.count()) {
      await tabBtn.click({ force: true });
      await page.waitForTimeout(1200);
      const screenPath = path.join(ARTIFACT_DIR, `snap_tab_${tab}.png`);
      await page.screenshot({ path: screenPath, fullPage: false });
      console.log(`Saved screenshot for ${tab} to ${screenPath}`);
    }
  }

  await browser.close();
  console.log('Finished capturing screenshots.');
})();
