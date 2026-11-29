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

  console.log('Navigating to http://127.0.0.1:4300...');
  await page.goto('http://127.0.0.1:4300');
  await page.waitForTimeout(1000);

  const userField = await page.$('#username');
  if (userField) {
    console.log('Submitting credentials...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    console.log('Waiting for sidebar navigation to mount...');
    await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 30000 });
    console.log('Sidebar mounted successfully!');
    await page.waitForTimeout(1000);
  }

  const tabsToCheck = [
    {
      tabId: 'dispatch',
      selector: 'app-dispatch tbody td button.btn-view, app-dispatch button.btn-action-view, app-dispatch tbody td button',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      tabId: 'vendors',
      selector: 'app-vendors tbody td button.btn-view, app-vendors button.btn-action-view, app-vendors tbody td button',
      closeSelector: '.drawer-close-btn, .btn-close-modal'
    },
    {
      tabId: 'transports',
      selector: 'app-transports tbody td button.btn-view, app-transports button.btn-action-view, app-transports tbody td button',
      closeSelector: '.btn-close-modal'
    },
    {
      tabId: 'invoices',
      selector: 'app-invoices tbody td button.btn-view, app-invoices .invoice-no-pill, app-invoices tbody td button',
      closeSelector: '.modal-close-btn, .btn-close-modal'
    },
    {
      tabId: 'raw-materials',
      selector: 'app-raw-materials tbody td button[title*="Inspect"], app-raw-materials tbody td button.btn-view, app-raw-materials tbody td button',
      closeSelector: '.drawer-close-btn, .btn-close-modal'
    },
    {
      tabId: 'sales',
      selector: 'app-sales tbody td button.btn-action-view, app-sales tbody td button',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      tabId: 'payments',
      selector: 'app-payments button.voucher-ref-link, app-payments tbody td button.btn-action-view, app-payments tbody td button',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      tabId: 'salaries',
      selector: 'app-salaries tbody td button.btn-view, app-salaries tbody td button',
      closeSelector: '.btn-close-modal, .btn-secondary'
    },
    {
      tabId: 'bank',
      selector: 'app-bank tbody td button.btn-view, app-bank tbody td button',
      closeSelector: '.btn-voucher-close, .btn-close-modal'
    },
    {
      tabId: 'expenses',
      selector: 'app-expenses tbody td button.btn-view, app-expenses tbody td button',
      closeSelector: '.btn-action-icon, .btn-close-modal'
    },
    {
      tabId: 'production',
      selector: 'app-production tbody td button.btn-view, app-production tbody td button',
      closeSelector: '.btn-dossier-close, .btn-close-modal'
    },
    {
      tabId: 'parties',
      selector: 'app-party tbody td button.btn-view, app-party tbody td button',
      closeSelector: '.btn-dossier-close, .btn-close-modal'
    }
  ];

  const summary = [];

  for (const t of tabsToCheck) {
    console.log(`\n================ Auditing Tab: ${t.tabId.toUpperCase()} ================`);
    try {
      // 1. Clear any open dialog or backdrop
      await page.evaluate(() => {
        const dialogs = document.querySelectorAll('.drawer-backdrop, .modal-backdrop, [class*="-backdrop"], [class*="-overlay"]');
        dialogs.forEach(d => {
          if (!d.querySelector('[role="dialog"], .modal-dialog, .dispatch-dossier-dialog, .waybill-modal-dialog, .invoice-modal-card')) {
            d.remove();
          }
        });
        const closeBtns = document.querySelectorAll('.btn-close-modal, .drawer-close-btn, .modal-close-btn, .btn-voucher-close, .btn-dossier-close');
        closeBtns.forEach(btn => btn.click());
      });
      await page.waitForTimeout(300);

      // 2. Click nav item via data-tab attribute
      const navItem = page.locator(`[data-tab="${t.tabId}"]`).first();
      if (await navItem.count() === 0) {
        console.log(`Tab ${t.tabId}: Nav item not found`);
        summary.push({ tab: t.tabId, status: 'NAV_NOT_FOUND' });
        continue;
      }
      await navItem.click({ force: true });
      console.log(`Tab ${t.tabId}: Navigated, waiting for data table...`);
      await page.waitForTimeout(2500);

      // 3. Locate action button
      const buttons = page.locator(t.selector);
      let count = await buttons.count();
      let opened = false;
      if (count > 0) {
        console.log(`Tab ${t.tabId}: Found ${count} buttons via primary selector`);
        try {
          await buttons.first().click({ timeout: 3000, force: true });
          await page.waitForTimeout(1000);
          opened = true;
        } catch (e) {
          console.log(`Tab ${t.tabId} click error: ${e.message}`);
        }
      } else {
        const componentTag = t.tabId === 'parties' ? 'app-party' : `app-${t.tabId}`;
        const fallback = page.locator(`${componentTag} tbody tr button, ${componentTag} button.btn-row-action, ${componentTag} button.btn-view, ${componentTag} button[title*="View"], ${componentTag} button[title*="Inspect"]`);
        count = await fallback.count();
        console.log(`Tab ${t.tabId}: Found ${count} buttons via fallback selector`);
        if (count > 0) {
          try {
            await fallback.first().click({ timeout: 3000, force: true });
            await page.waitForTimeout(1000);
            opened = true;
          } catch(e) {}
        }
      }

      // 4. Modal validation
      const modal = page.locator('.dossier-modal-backdrop, .dispatch-dossier-overlay, .waybill-modal-backdrop, .invoice-modal-overlay, .grn-voucher-backdrop, .sales-dossier-overlay, .salary-slip-modal-backdrop, .voucher-modal-backdrop, .voucher-modal-overlay, .receipt-voucher-dialog, .modal-backdrop-custom, .dossier-modal-container, .modal.show, [class*="-modal-backdrop"], [class*="-overlay"]').first();
      const isVisible = (await modal.count() > 0) && (await modal.isVisible());
      console.log(`Tab ${t.tabId}: Pop card visible = ${isVisible}`);

      if (isVisible) {
        // Screenshot Pop Card (Screen media)
        const screenPath = path.join(ARTIFACT_DIR, `final_popcard_${t.tabId}.png`);
        await page.screenshot({ path: screenPath });

        // Emulate Print Media
        await page.emulateMedia({ media: 'print' });
        const printPath = path.join(ARTIFACT_DIR, `final_print_${t.tabId}.png`);
        await page.screenshot({ path: printPath });

        // Audit print CSS DOM properties
        const audit = await page.evaluate(() => {
          const els = Array.from(document.querySelectorAll('*'));
          let darkCount = 0;
          const darkDetails = [];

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
                // Dark background threshold (< 60,60,60) excluding the official emerald header
                if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                  darkCount++;
                  darkDetails.push({ tag: el.tagName, class: el.className, bg, w: Math.round(rect.width), h: Math.round(rect.height) });
                }
              }
            }
          }

          // Check for official corporate letterhead
          const hasLetterhead = !!document.querySelector('.print-official-letterhead, .letterhead-header, .slip-header-block, .invoice-company-header, .voucher-letterhead, .dossier-letterhead');
          // Check for verification seal
          const hasSeal = !!document.querySelector('.corporate-seal, .official-corporate-seal, .official-stamp-seal');

          return { darkCount, darkDetails, hasLetterhead, hasSeal };
        });

        console.log(`Tab ${t.tabId}: Dark Elements: ${audit.darkCount}, Letterhead: ${audit.hasLetterhead}, Seal: ${audit.hasSeal}`);
        summary.push({
          tab: t.tabId,
          status: 'PASS',
          darkCount: audit.darkCount,
          hasLetterhead: audit.hasLetterhead,
          hasSeal: audit.hasSeal
        });

        // Revert back to screen media
        await page.emulateMedia({ media: 'screen' });

        // Close modal
        try {
          const closeBtn = page.locator(t.closeSelector).first();
          if (await closeBtn.count() > 0 && await closeBtn.isVisible()) {
            await closeBtn.click({ timeout: 1000, force: true });
            await page.waitForTimeout(400);
          } else {
            await page.keyboard.press('Escape');
            await page.waitForTimeout(400);
          }
        } catch (e) {
          await page.keyboard.press('Escape');
          await page.waitForTimeout(400);
        }
      } else {
        summary.push({ tab: t.tabId, status: 'NO_MODAL_FOUND' });
      }
    } catch (err) {
      console.error(`Tab ${t.tabId} audit error:`, err.message);
      summary.push({ tab: t.tabId, status: 'ERROR', message: err.message });
      try {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
      } catch (e) {}
    }
  }

  await browser.close();
  console.log('\n================ COMPLETE 12-TAB AUDIT REPORT ================');
  console.log(JSON.stringify(summary, null, 2));
})();
