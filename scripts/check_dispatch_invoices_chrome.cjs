const p = require('../frontend/node_modules/playwright');
const path = require('path');
const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

(async () => {
  const b = await p.chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load' });
  await page.fill('#username', 'SUPER_ADMIN');
  await page.fill('#password', 'superadmin123');
  await page.click('#login-submit-btn', { force: true });
  await page.waitForSelector('.sidebar [data-tab]', { timeout: 60000 });
  await page.waitForTimeout(1000);

  for (const t of [
    { tabId: 'dispatch', btnSel: 'app-dispatch tbody td button.btn-view, button[title*="Delivery Challan"]:visible', dgSel: '.dispatch-dossier-dialog', closeSel: '.btn-close-modal' },
    { tabId: 'invoices', btnSel: 'app-invoices tbody td button.btn-view:visible, app-invoices span.invoice-no-pill:visible', dgSel: '.invoice-modal-card', closeSel: '.modal-close-btn, .btn-close-modal' }
  ]) {
    await page.locator(`[data-tab="${t.tabId}"]`).click({ force: true });
    await page.waitForTimeout(2000);
    const btn = page.locator(t.btnSel).first();
    await btn.waitFor({ state: 'visible', timeout: 25000 });
    await btn.click({ force: true });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `chrome_popcard_${t.tabId}.png`) });
    const m = await page.evaluate((s) => {
      const dg = document.querySelector(s);
      if (!dg) return { found: false };
      const r = dg.getBoundingClientRect();
      const ps = getComputedStyle(dg.parentElement);
      return { found: true, width: Math.round(r.width), height: Math.round(r.height), offsetX: Math.round(r.left + r.width / 2 - 720), offsetY: Math.round(r.top + r.height / 2 - 450), parentBlur: ps.backdropFilter };
    }, t.dgSel);
    console.log(t.tabId, JSON.stringify(m));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  await b.close();
})();
