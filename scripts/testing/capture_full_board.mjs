import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');

async function capture() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1800 } });
  await page.goto('http://127.0.0.1:4300');
  await page.evaluate(() => {
    localStorage.setItem('futane_token', 'mock_token');
    localStorage.setItem('futane_user', JSON.stringify({ username: 'SUPER_ADMIN', role: 'SUPER_ADMIN' }));
  });
  await page.reload();
  await page.waitForTimeout(1000);
  // Click sidebar Analytics item
  await page.locator('.sidebar-nav-item', { hasText: 'Analytics' }).first().click();
  await page.waitForTimeout(600);
  // Switch to Executive Power BI Suite
  await page.locator('#btn-view-embed').click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/44d60365-f276-4857-be61-439f25b45663/powerbi_boardroom_verified.png', fullPage: true });
  console.log('Saved powerbi_boardroom_verified.png successfully');
  await browser.close();
}

capture().catch(err => {
  console.error(err);
  process.exit(1);
});
