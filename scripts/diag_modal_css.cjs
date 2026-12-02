const p = require('../frontend/node_modules/playwright');
(async () => {
  const b = await p.chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load' });
  await page.fill('#username', 'SUPER_ADMIN');
  await page.fill('#password', 'superadmin123');
  await page.click('#login-submit-btn');
  await page.waitForSelector('.sidebar [data-tab]');

  await page.locator('[data-tab="dispatch"]').click({ force: true });
  const btn = page.locator('button[title*="Delivery Challan"]:visible').first();
  await btn.waitFor({ state: 'visible' });
  await btn.click({ force: true });
  await page.waitForTimeout(500);
  console.log('DISPATCH:', await page.evaluate(() => {
    const d = document.querySelector('.dispatch-dossier-dialog');
    const s = getComputedStyle(d);
    return { hasAppContainer: !!d.closest('.app-container'), parentClass: d.parentElement?.className, pos: s.position, top: s.top, left: s.left, transform: s.transform, anim: s.animationName, margin: s.margin };
  }));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  await page.locator('[data-tab="parties"]').click({ force: true });
  const pb = page.locator('app-party button.btn-view:visible').first();
  await pb.waitFor({ state: 'visible' });
  await pb.click({ force: true });
  await page.waitForTimeout(500);
  console.log('PARTIES:', await page.evaluate(() => {
    const d = document.querySelector('app-party .dossier-modal-container');
    const s = getComputedStyle(d);
    return { hasAppContainer: !!d.closest('.app-container'), parentClass: d.parentElement?.className, prevSibClass: d.previousElementSibling?.className, pos: s.position, top: s.top, left: s.left, transform: s.transform, anim: s.animationName, margin: s.margin };
  }));
  await b.close();
})();
