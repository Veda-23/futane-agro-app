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

  // In print mode, let's check every element's computed bounding rect and background
  await page.emulateMedia({ media: 'print' });
  await page.waitForTimeout(400);

  const printElements = await page.evaluate(() => {
    const list = [];
    document.querySelectorAll('*').forEach(el => {
      const s = window.getComputedStyle(el);
      const isVisible = s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
      if (!isVisible) return;
      const rect = el.getBoundingClientRect();
      const bg = s.backgroundColor;
      const bgImg = s.backgroundImage;
      if (rect.height > 10 && rect.width > 10) {
        list.push({
          tag: el.tagName,
          cls: el.className,
          id: el.id,
          bg: bg,
          bgImg: bgImg !== 'none' ? bgImg.substring(0, 30) : 'none',
          top: Math.round(rect.top),
          bottom: Math.round(rect.bottom),
          left: Math.round(rect.left),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          pos: s.position
        });
      }
    });
    return list;
  });

  console.log('PRINT ELEMENTS COUNT:', printElements.length);
  const bottomElements = printElements.filter(e => e.top > 350 || e.bottom > 500);
  console.log('Bottom elements in print:', JSON.stringify(bottomElements, null, 2));

  await browser.close();
})();
