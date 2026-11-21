import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('LOG:', msg.text()));
  page.on('pageerror', err => console.log('ERR:', err.message));
  page.on('crash', () => console.log('CRASHED!'));

  console.log('Navigating to http://127.0.0.1:4300...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load' });
  console.log('Title:', await page.title());
  await browser.close();
  console.log('Done cleanly!');
}

test().catch(console.error);

