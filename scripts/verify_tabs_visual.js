const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../frontend/node_modules/playwright'));

const ARTIFACTS_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

async function verifyTabs() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--js-flags=--max-old-space-size=512']
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });

  const page = await context.newPage();

  console.log('Navigating to http://127.0.0.1:4300 ...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'networkidle', timeout: 30000 });

  // Helper to ensure authenticated state if login page appears
  const currentUrl = page.url();
  console.log('Current URL:', currentUrl);
  if (currentUrl.includes('/login')) {
    console.log('Logging in...');
    await page.fill('input[type="text"], input[name="username"], input[name="email"]', 'admin');
    await page.fill('input[type="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle' });
  }

  const tabsToVerify = [
    { name: 'sales', url: 'http://127.0.0.1:4300/sales', selector: '.sales-table, table' },
    { name: 'raw-materials', url: 'http://127.0.0.1:4300/raw-materials', selector: '.enterprise-raw-table, table' },
    { name: 'inventory', url: 'http://127.0.0.1:4300/inventory', selector: '.inv-table, table' },
    { name: 'vendors', url: 'http://127.0.0.1:4300/vendors', selector: '.vendors-table, table' },
    { name: 'employees', url: 'http://127.0.0.1:4300/employees', selector: '.employees-table, .staff-table, table' },
    { name: 'machines', url: 'http://127.0.0.1:4300/machines', selector: '.enterprise-machines-table, table' }
  ];

  for (const tab of tabsToVerify) {
    try {
      console.log(`Checking tab: ${tab.name} (${tab.url})`);
      await page.goto(tab.url, { waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForTimeout(1000);

      const screenshotPath = path.join(ARTIFACTS_DIR, `verified_${tab.name}_centered_uniform.png`);
      await page.screenshot({ path: screenshotPath, fullPage: false });
      console.log(`Saved screenshot: ${screenshotPath}`);
    } catch (err) {
      console.error(`Error on tab ${tab.name}:`, err.message);
    }
  }

  await browser.close();
  console.log('Verification run finished.');
}

verifyTabs().catch(console.error);
