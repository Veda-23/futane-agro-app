import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');

async function check() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1440, height: 900 });
  
  for (const tab of ['raw-materials', 'inventory', 'employees', 'expenses', 'bank', 'parties', 'vendors', 'dispatch']) {
    await page.goto(`http://127.0.0.1:4300/${tab}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    const ths = await page.$$eval('table thead th', els => els.map(e => e.innerText.trim().replace(/\n/g, ' ')));
    const searchWidth = await page.$eval('.toolbar-search-box, .search-input-box, .search-box', el => window.getComputedStyle(el).width).catch(() => 'N/A');
    const toolbarDisplay = await page.$eval('.table-toolbar-container, .table-unified-toolbar, .table-toolbar', el => {
      const cs = window.getComputedStyle(el);
      return { display: cs.display, justifyContent: cs.justifyContent, padding: cs.padding, border: cs.border };
    }).catch(() => 'N/A');
    console.log(`=== TAB: ${tab} ===`);
    console.log('THs:', ths);
    console.log('Search width:', searchWidth);
    console.log('Toolbar style:', toolbarDisplay);
  }
  await browser.close();
}

check().catch(console.error);
