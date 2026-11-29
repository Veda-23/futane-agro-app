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
  await page.waitForTimeout(1000);

  const userField = page.locator('#username');
  if (await userField.count() > 0) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('button.cta-primary-btn');
    console.log('Submitted login credentials, awaiting dashboard...');
    try {
      await page.waitForSelector('.sidebar', { timeout: 25000 });
      console.log('Sidebar detected successfully!');
    } catch(e) {
      console.log('Wait for sidebar timeout, waiting additional 5s...');
      await page.waitForTimeout(5000);
    }
  }

  const tabsToCheck = [
    {
      tabId: 'dispatch',
      navLabel: 'Dispatch',
      selector: 'app-dispatch tbody td button.btn-view, app-dispatch tbody td button[title*="View"], app-dispatch tbody td button',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      tabId: 'vendors',
      navLabel: 'Vendors',
      selector: 'app-vendors tbody td button.btn-view, app-vendors tbody td button[title*="View"], app-vendors tbody td button',
      closeSelector: '.drawer-close-btn, .btn-close-modal'
    },
    {
      tabId: 'transports',
      navLabel: 'Transport',
      selector: 'app-transports tbody td button.btn-view, app-transports tbody td button[title*="View"], app-transports tbody td button',
      closeSelector: '.btn-close-modal'
    },
    {
      tabId: 'invoices',
      navLabel: 'Invoices',
      selector: 'app-invoices tbody td button.btn-view, app-invoices .invoice-no-pill, app-invoices tbody td button',
      closeSelector: '.modal-close-btn, .btn-close-modal'
    },
    {
      tabId: 'raw-materials',
      navLabel: 'Raw Materials',
      selector: 'app-raw-materials tbody td button[title*="Inspect"], app-raw-materials tbody td button.btn-view, app-raw-materials tbody td button',
      closeSelector: '.drawer-close-btn, .btn-close-modal'
    },
    {
      tabId: 'sales',
      navLabel: 'Sales',
      selector: 'app-sales tbody td button.btn-action-view, app-sales tbody td button[title*="order dossier"]',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      tabId: 'payments',
      navLabel: 'Payments',
      selector: 'app-payments button.voucher-ref-link, app-payments tbody td button.btn-action-view',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      tabId: 'salaries',
      navLabel: 'Salaries',
      selector: 'app-salaries tbody td button.btn-view',
      closeSelector: '.btn-close-modal, .btn-secondary'
    },
    {
      tabId: 'bank',
      navLabel: 'Bank',
      selector: 'app-bank tbody td button.btn-view, app-bank tbody td button',
      closeSelector: '.btn-voucher-close, .btn-close-modal'
    },
    {
      tabId: 'expenses',
      navLabel: 'Expenses',
      selector: 'app-expenses tbody td button.btn-view, app-expenses tbody td button',
      closeSelector: '.btn-action-icon, .btn-close-modal'
    },
    {
      tabId: 'production',
      navLabel: 'Production',
      selector: 'app-production tbody td button.btn-view, app-production tbody td button',
      closeSelector: '.btn-dossier-close, .btn-close-modal'
    },
    {
      tabId: 'parties',
      navLabel: 'Parties',
      selector: 'app-party tbody td button.btn-view, app-party tbody td button',
      closeSelector: '.btn-dossier-close, .btn-close-modal'
    }
  ];

  const summary = [];

  for (const t of tabsToCheck) {
    console.log(`\n================ Testing ${t.tabId.toUpperCase()} ================`);
    try {
      // 1. Force close any lingering modals or backdrops from previous tab
      await page.evaluate(() => {
        const backdrops = document.querySelectorAll('.drawer-backdrop, .modal-backdrop, .dossier-modal-backdrop, [class*="-backdrop"]');
        backdrops.forEach(b => {
          if (!b.querySelector('.dispatch-dossier-dialog, .waybill-modal-dialog, .invoice-modal-card, .grn-voucher-dialog, .sales-dossier-dialog, .voucher-modal-dialog, .salary-slip-modal-dialog, .production-modal-dialog, .party-modal-dialog, .dossier-voucher-dialog')) {
            b.remove();
          }
        });
        const closeBtns = document.querySelectorAll('.drawer-close-btn, .btn-close-modal, .modal-close-btn');
        closeBtns.forEach(btn => btn.click());
      });
      await page.waitForTimeout(300);

      // 2. Click nav item
      let navItem = page.locator(`.sidebar li[data-tab="${t.tabId}"]`).first();
      if (await navItem.count() === 0) {
        navItem = page.locator('.sidebar .nav-label').filter({ hasText: new RegExp('^' + t.navLabel + '$', 'i') }).first();
      }
      if (await navItem.count() === 0) {
        console.log(`Tab ${t.tabId}: Nav item not found`);
        summary.push({ tab: t.tabId, status: 'NAV_NOT_FOUND' });
        continue;
      }
      await navItem.click({ force: true });
      await page.waitForTimeout(1000);

      // 3. Find and click action button
      const buttons = page.locator(t.selector);
      const count = await buttons.count();
      console.log(`Tab ${t.tabId}: Found ${count} buttons matching '${t.selector}'`);
      
      let opened = false;
      if (count > 0) {
        try {
          await buttons.first().click({ timeout: 3000, force: true });
          await page.waitForTimeout(1000);
          opened = true;
        } catch(e) {
          console.log(`Tab ${t.tabId} click error:`, e.message);
        }
      }

      // 4. Check modal visibility
      const modal = page.locator('.dossier-modal-backdrop, .dispatch-dossier-overlay, .waybill-modal-backdrop, .invoice-modal-overlay, .grn-voucher-backdrop, .sales-dossier-overlay, .salary-slip-modal-backdrop, .voucher-modal-backdrop, .voucher-modal-overlay, .receipt-voucher-dialog, .modal-backdrop-custom, .dossier-modal-container, .modal.show, [class*="-modal-backdrop"], [class*="-overlay"]').first();
      
      const isVisible = (await modal.count() > 0) && (await modal.isVisible());
      console.log(`Tab ${t.tabId}: Pop card visible = ${isVisible}`);

      if (isVisible) {
        // Capture on-screen pop card
        const screenPath = path.join(ARTIFACT_DIR, `final_popcard_${t.tabId}.png`);
        await page.screenshot({ path: screenPath });

        // Emulate print media
        await page.emulateMedia({ media: 'print' });
        const printPath = path.join(ARTIFACT_DIR, `final_print_${t.tabId}.png`);
        await page.screenshot({ path: printPath });

        // Inspect print document properties
        const docAudit = await page.evaluate(() => {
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
                if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                  darkCount++;
                  darkDetails.push({ tag: el.tagName, class: el.className, bg, w: Math.round(rect.width), h: Math.round(rect.height) });
                }
              }
            }
          }

          // Check for long raw 36-character UUIDs
          const bodyText = document.body.innerText;
          const uuidMatches = bodyText.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi) || [];

          // Check letterhead and seal
          const hasLetterhead = !!document.querySelector('.print-official-letterhead, .letterhead-header, .slip-header-block, .invoice-company-header, .voucher-letterhead, .dossier-letterhead');
          const hasSeal = !!document.querySelector('.corporate-seal, .official-corporate-seal, .official-stamp-seal');

          return { darkCount, darkDetails, rawUuidCount: uuidMatches.length, hasLetterhead, hasSeal };
        });

        console.log(`Tab ${t.tabId} print dark elements: ${docAudit.darkCount}, UUIDs: ${docAudit.rawUuidCount}, Letterhead: ${docAudit.hasLetterhead}, Seal: ${docAudit.hasSeal}`);
        summary.push({ tab: t.tabId, status: 'PASS', darkCount: docAudit.darkCount, darks: docAudit.darkDetails, letterhead: docAudit.hasLetterhead, seal: docAudit.hasSeal });

        // Reset to screen media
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
        } catch(e) {
          await page.keyboard.press('Escape');
          await page.waitForTimeout(400);
        }
      } else {
        summary.push({ tab: t.tabId, status: 'NO_MODAL_FOUND' });
      }
    } catch(err) {
      console.error(`Tab ${t.tabId} error:`, err.message);
      summary.push({ tab: t.tabId, status: 'ERROR', message: err.message });
      try {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
      } catch(e) {}
    }
  }

  await browser.close();
  console.log('\n================ FINAL 12-TAB AUDIT SUMMARY ================');
  console.log(JSON.stringify(summary, null, 2));
})();
