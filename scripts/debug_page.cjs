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
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/debug_initial_page.png' });
  
  const content = await page.content();
  console.log('Page title:', await page.title());
  console.log('URL:', page.url());
  console.log('Has #username:', content.includes('id="username"'));
  console.log('Has app-sidebar:', content.includes('app-sidebar'));
  console.log('Has data-tab:', content.includes('data-tab'));
  
  // Find all nav items or list items
  const navItems = await page.evaluate(() => {
    const items = [];
    document.querySelectorAll('li, .nav-item, a, button').forEach(el => {
      const txt = el.textContent.trim();
      if (txt.length > 0 && txt.length < 30) {
        items.push({ tag: el.tagName, txt, tab: el.getAttribute('data-tab'), cls: el.className });
      }
    });
    return items;
  });
  console.log('Nav/interactive items found:', JSON.stringify(navItems.slice(0, 25), null, 2));

  await browser.close();
})();
