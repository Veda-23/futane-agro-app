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

  const tabs = [
    {
      id: 'dispatch',
      tabSelector: 'li[data-tab="dispatch"]',
      btnSelector: 'app-dispatch button.btn-row-action.btn-view, app-dispatch tbody td button.btn-view, app-dispatch tbody td button',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      id: 'vendors',
      tabSelector: 'li[data-tab="vendors"]',
      btnSelector: 'app-vendors tbody td button.btn-view, app-vendors tbody td button',
      closeSelector: '.drawer-close-btn, .btn-close-modal'
    },
    {
      id: 'transports',
      tabSelector: 'li[data-tab="transports"]',
      btnSelector: 'app-transports tbody td button.btn-view, app-transports tbody td button',
      closeSelector: '.btn-close-modal'
    },
    {
      id: 'raw-materials',
      tabSelector: 'li[data-tab="raw-materials"]',
      btnSelector: 'app-raw-materials tbody td button[title*="Inspect"], app-raw-materials tbody td button',
      closeSelector: '.drawer-close-btn, .btn-close-modal'
    },
    {
      id: 'sales',
      tabSelector: 'li[data-tab="sales"]',
      btnSelector: 'app-sales button.btn-action-view[title*="order dossier"], app-sales button.btn-action-view',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      id: 'salaries',
      tabSelector: 'li[data-tab="salaries"]',
      btnSelector: 'app-salaries tbody td button.btn-view',
      closeSelector: '.btn-close-modal, .btn-secondary'
    },
    {
      id: 'expenses',
      tabSelector: 'li[data-tab="expenses"]',
      btnSelector: 'app-expenses tbody td button.btn-view',
      closeSelector: '.btn-action-icon, .btn-close-modal'
    },
    {
      id: 'production',
      tabSelector: 'li[data-tab="production"]',
      btnSelector: 'app-production tbody td button.btn-view',
      closeSelector: '.btn-dossier-close, .btn-close-modal'
    },
    {
      id: 'parties',
      tabSelector: 'li[data-tab="parties"]',
      btnSelector: 'app-party button[title*="Client Dossier"], app-party tbody td button.btn-view',
      closeSelector: '.btn-dossier-close, .btn-close-modal'
    },
    {
      id: 'payments',
      tabSelector: 'li[data-tab="payments"]',
      btnSelector: 'app-payments button.voucher-ref-link, app-payments tbody td button.btn-action-view',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      id: 'bank',
      tabSelector: 'li[data-tab="bank"]',
      btnSelector: 'app-bank tbody td button.btn-view',
      closeSelector: '.btn-voucher-close, .btn-close-modal'
    }
  ];

  const results = [];

  for (const t of tabs) {
    console.log(`\nTesting Tab: ${t.id}...`);
    try {
      // Clean up previous drawers/backdrops
      await page.evaluate(() => {
        document.querySelectorAll('.drawer-backdrop, .modal-backdrop-custom, .dossier-modal-backdrop, .dispatch-dossier-overlay, .voucher-modal-overlay').forEach(el => el.remove());
      });

      const navLi = page.locator(t.tabSelector).first();
      if (await navLi.count() === 0) {
        console.log(`  Nav selector ${t.tabSelector} not found`);
        results.push({ id: t.id, status: 'NAV_NOT_FOUND' });
        continue;
      }
      await navLi.click({ force: true });
      await page.waitForTimeout(1200);

      const btns = page.locator(t.btnSelector);
      const count = await btns.count();
      console.log(`  Found ${count} buttons for ${t.id}`);
      if (count === 0) {
        results.push({ id: t.id, status: 'NO_BUTTONS' });
        continue;
      }

      await btns.first().click({ force: true, timeout: 3000 });
      await page.waitForTimeout(1000);

      // Check modal
      const modal = page.locator('.dossier-voucher-dialog, .dispatch-dossier-dialog, .waybill-modal-dialog, .invoice-modal-card, .grn-voucher-dialog, .sales-dossier-dialog, .voucher-modal-dialog, .salary-slip-modal-dialog, .modal-dialog-voucher, .party-modal-dialog, .voucher-modal-container, .dossier-modal-container').first();
      
      const isVisible = (await modal.count() > 0) && (await modal.isVisible());
      console.log(`  Modal visible: ${isVisible}`);

      if (isVisible) {
        // Screenshot screen popcard
        await page.screenshot({ path: path.join(ARTIFACT_DIR, `verified_popcard_${t.id}.png`) });

        // Emulate print
        await page.emulateMedia({ media: 'print' });
        await page.screenshot({ path: path.join(ARTIFACT_DIR, `verified_print_${t.id}.png`) });

        // Check dark elements in print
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

        console.log(`  Dark elements in print: ${darks.length}`);
        results.push({ id: t.id, status: 'PASS', darkCount: darks.length, darks });

        // Reset to screen media
        await page.emulateMedia({ media: 'screen' });

        // Close modal
        try {
          const closeBtn = page.locator(t.closeSelector).first();
          if (await closeBtn.count() > 0 && await closeBtn.isVisible()) {
            await closeBtn.click({ timeout: 1000, force: true });
          } else {
            await page.keyboard.press('Escape');
          }
        } catch(e) {
          await page.keyboard.press('Escape');
        }
        await page.waitForTimeout(400);
      } else {
        results.push({ id: t.id, status: 'MODAL_NOT_OPENED' });
      }
    } catch(err) {
      console.error(`  Error in ${t.id}:`, err.message);
      results.push({ id: t.id, status: 'ERROR', error: err.message });
    }
  }

  await browser.close();
  console.log('\n================ FINAL RESULTS ================');
  console.log(JSON.stringify(results, null, 2));
})();
