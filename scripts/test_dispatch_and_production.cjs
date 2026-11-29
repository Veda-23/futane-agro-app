const fs = require('fs');
const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);

  const userField = page.locator('#username');
  if (await userField.count() > 0) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('button.cta-primary-btn');
    await page.waitForTimeout(3000);
  }

  const targets = [
    {
      id: 'dispatch',
      nav: 'Dispatch',
      btn: 'app-dispatch button.btn-row-action.btn-view, app-dispatch button[title*="Delivery Challan"], app-dispatch button[aria-label="View dossier"]'
    },
    {
      id: 'production',
      nav: 'Production',
      btn: 'app-production tbody td button.btn-view'
    },
    {
      id: 'parties',
      nav: 'Parties',
      btn: 'app-party button[title*="Client Dossier"], app-party tbody td button.btn-view'
    }
  ];

  for (const t of targets) {
    console.log(`\nTesting ${t.id}...`);
    // Remove lingering backdrop
    await page.evaluate(() => {
      document.querySelectorAll('.drawer-backdrop, .modal-backdrop, .dossier-modal-backdrop, .dispatch-dossier-overlay').forEach(el => el.remove());
    });

    const nav = page.locator('.sidebar .nav-label').filter({ hasText: new RegExp('^' + t.nav + '$', 'i') }).first();
    await nav.click({ force: true });
    await page.waitForTimeout(1500);

    const btn = page.locator(t.btn).first();
    const count = await page.locator(t.btn).count();
    console.log(`  Buttons found: ${count}`);
    if (count > 0) {
      await btn.click({ force: true });
      await page.waitForTimeout(1000);

      // Emulate print
      await page.emulateMedia({ media: 'print' });
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `verified_print_${t.id}.png`) });

      // Check dark elements
      const darks = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('*'));
        let darkList = [];
        for (const el of els) {
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
          const bg = style.backgroundColor;
          const rect = el.getBoundingClientRect();
          if (rect.width > 40 && rect.height > 25) {
            const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
            if (m) {
              const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3]);
              const a = m[4] !== undefined ? parseFloat(m[4]) : 1.0;
              if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                darkList.push({ tag: el.tagName, class: el.className, bg, w: Math.round(rect.width), h: Math.round(rect.height) });
              }
            }
          }
        }
        return darkList;
      });

      console.log(`  ${t.id} print dark elements:`, darks.length, darks);
      await page.emulateMedia({ media: 'screen' });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }
  }

  await browser.close();
  console.log('=== COMPLETE ===');
})();
