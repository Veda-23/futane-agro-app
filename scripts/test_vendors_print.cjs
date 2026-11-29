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
  await page.waitForTimeout(600);

  const userField = page.locator('#username');
  if (await userField.count() > 0) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForTimeout(1000);
  }

  // Go to Vendors
  const vendorsNav = page.locator('.nav-item, li, a').filter({ hasText: /^Vendors$/ }).first();
  await vendorsNav.click();
  await page.waitForTimeout(1000);

  const vendorBtn = page.locator('app-vendors tbody td button.btn-view, app-vendors tbody td button[title*="View"]').first();
  await vendorBtn.click();
  await page.waitForTimeout(800);

  // Take screenshot of modal on screen
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/current_screen_vendors.png' });

  // Emulate print
  await page.emulateMedia({ media: 'print' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/current_print_vendors.png', fullPage: true });

  // Find all elements visible in print and check what is at bottom
  const visibleElements = await page.evaluate(() => {
    const list = [];
    document.querySelectorAll('*').forEach(el => {
      const cs = window.getComputedStyle(el);
      if (cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0') {
        const bg = cs.backgroundColor;
        const rect = el.getBoundingClientRect();
        if (rect.height > 20 && rect.width > 50) {
          list.push({
            tag: el.tagName,
            cls: el.className,
            id: el.id,
            bg: bg,
            top: rect.top,
            bottom: rect.bottom,
            height: rect.height,
            width: rect.width,
            pos: cs.position
          });
        }
      }
    });
    return list;
  });

  console.log('Visible elements count:', visibleElements.length);
  // Log any elements with dark backgrounds or positioned fixed/absolute
  const suspects = visibleElements.filter(e => {
    return e.pos === 'fixed' || e.pos === 'absolute' || (e.bg && !e.bg.includes('rgba(0, 0, 0, 0)') && !e.bg.includes('rgb(255, 255, 255)') && !e.bg.includes('rgba(255, 255, 255'));
  });
  console.log('Suspect elements:', JSON.stringify(suspects, null, 2));

  await browser.close();
})();
