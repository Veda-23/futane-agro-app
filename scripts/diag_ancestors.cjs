const p = require('../frontend/node_modules/playwright');
(async () => {
  const b = await p.chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load' });
  await page.fill('#username', 'SUPER_ADMIN');
  await page.fill('#password', 'superadmin123');
  await page.click('#login-submit-btn', { force: true });
  await page.waitForSelector('.sidebar [data-tab]', { timeout: 60000 });

  await page.locator('[data-tab="transports"]').click({ force: true });
  const btn = page.locator('app-transports tbody td button.btn-view:visible').first();
  await btn.waitFor({ state: 'visible', timeout: 20000 });
  await btn.click({ force: true });
  await page.waitForTimeout(500);

  console.log('TRANSPORTS ANCESTORS:', await page.evaluate(() => {
    const ov = document.querySelector('.waybill-modal-backdrop');
    const out = [];
    let cur = ov;
    while (cur && cur !== document.documentElement) {
      const s = getComputedStyle(cur);
      const r = cur.getBoundingClientRect();
      out.push({
        tag: cur.tagName,
        cls: (cur.className || '').toString().slice(0, 60),
        left: Math.round(r.left),
        top: Math.round(r.top),
        pos: s.position,
        transform: s.transform,
        filter: s.filter,
        backdropFilter: s.backdropFilter,
        contain: s.contain,
        willChange: s.willChange
      });
      cur = cur.parentElement;
    }
    return out;
  }));
  await b.close();
})();
