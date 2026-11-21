import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const path = require('path');
const { chromium } = require('../frontend/node_modules/playwright');

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

async function captureTab(tab) {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--js-flags=--max-old-space-size=256']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  if (await page.locator('#username').count() > 0) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForTimeout(2000);
  }

  const tabSelector = `li[data-tab="${tab}"]`;
  if (await page.locator(tabSelector).count() > 0) {
    await page.click(tabSelector);
    await page.waitForTimeout(1200);
  }

  const shotPath = path.join(ARTIFACT_DIR, `verified_master_${tab}.png`);
  await page.screenshot({ path: shotPath });
  console.log(`[${tab}] Verified & saved to: ${shotPath}`);

  await browser.close();
}

async function runAll() {
  const remaining = [
    'invoices'
  ];

  for (const t of remaining) {
    try {
      await captureTab(t);
    } catch (e) {
      console.error(`Error capturing [${t}]:`, e.message);
    }
  }
}

runAll().catch(console.error);
