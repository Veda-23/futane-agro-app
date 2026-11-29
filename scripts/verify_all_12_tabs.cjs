const fs = require('fs');
const path = require('path');
const http = require('http');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  
  console.log('Navigating to http://127.0.0.1:4300 ...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'commit', timeout: 20000 });
  await page.waitForTimeout(2000);

  const usernameCount = await page.locator('#username').count();
  if (usernameCount > 0) {
    console.log('Logging in as SUPER_ADMIN...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('button.cta-primary-btn');
    await page.waitForSelector('.sidebar li[data-tab]', { timeout: 15000 });
    console.log('Logged in successfully, sidebar loaded!');
  } else {
    console.log('Already logged in, sidebar ready!');
  }
  await page.waitForTimeout(1500);

  const tabsToCheck = [
    {
      tabId: 'dispatch',
      navLabel: 'Dispatch',
      selector: 'app-dispatch tbody td button',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      tabId: 'vendors',
      navLabel: 'Vendors',
      selector: 'app-vendors tbody td button',
      closeSelector: '.drawer-close-btn, .btn-close-modal'
    },
    {
      tabId: 'transports',
      navLabel: 'Transport',
      selector: 'app-transports tbody td button',
      closeSelector: '.btn-close-modal'
    },
    {
      tabId: 'invoices',
      navLabel: 'Invoices',
      selector: 'app-invoices tbody td button',
      closeSelector: '.modal-close-btn, .btn-close-modal'
    },
    {
      tabId: 'raw-materials',
      navLabel: 'Raw Materials',
      selector: 'app-raw-materials tbody td button',
      closeSelector: '.drawer-close-btn, .btn-close-modal'
    },
    {
      tabId: 'sales',
      navLabel: 'Sales',
      selector: 'app-sales tbody td button[title*="Dossier"], app-sales tbody td button.btn-action-view, app-sales tbody td button',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      tabId: 'payments',
      navLabel: 'Payments',
      selector: 'app-payments tbody td button[title*="Voucher"], app-payments tbody td button.btn-action-view, app-payments tbody td button',
      closeSelector: '.btn-close-modal, .drawer-close-btn'
    },
    {
      tabId: 'salaries',
      navLabel: 'Salaries',
      selector: 'app-salaries tbody td button[title*="Slip"], app-salaries tbody td button.btn-action-view, app-salaries tbody td button',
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
      let navItem = page.locator(`.sidebar li[data-tab="${t.tabId}"]`).first();
      if (await navItem.count() === 0) {
        navItem = page.locator('.sidebar .nav-label').filter({ hasText: new RegExp('^' + t.navLabel + '$', 'i') }).first();
      }
      if (await navItem.count() === 0) {
        console.log(`Tab ${t.tabId}: Nav item not found`);
        summary.push({ tab: t.tabId, status: 'NAV_NOT_FOUND' });
        continue;
      }
      await page.evaluate(() => {
        document.querySelectorAll('.drawer-backdrop, [class*="-backdrop"], [class*="-overlay"]').forEach(el => el.remove());
      }).catch(() => {});
      await navItem.click({ force: true });
      await page.waitForTimeout(1500);

      const buttons = page.locator(t.selector);
      const count = await buttons.count();
      console.log(`Tab ${t.tabId}: Found ${count} buttons matching '${t.selector}'`);
      
      let opened = false;
      for (let i = 0; i < Math.min(count, 8); i++) {
        const btn = buttons.nth(i);
        const title = (await btn.getAttribute('title')) || '';
        const cls = (await btn.getAttribute('class')) || '';
        if (title.toLowerCase().includes('view') || title.toLowerCase().includes('inspect') || 
            title.toLowerCase().includes('dossier') || title.toLowerCase().includes('voucher') ||
            title.toLowerCase().includes('slip') || title.toLowerCase().includes('invoice') ||
            cls.includes('btn-view') || cls.includes('view-icon') || cls.includes('btn-action-view') || count <= 5) {
          try {
            await btn.click({ timeout: 2000 });
            await page.waitForTimeout(800);
            opened = true;
            break;
          } catch(e) {}
        }
      }

      if (!opened && count > 0) {
        try {
          await buttons.first().click({ timeout: 2000 });
          await page.waitForTimeout(800);
          opened = true;
        } catch(e) {}
      }

      const modal = page.locator('.dossier-modal-backdrop, .dispatch-dossier-overlay, .waybill-modal-backdrop, .invoice-modal-overlay, .grn-voucher-backdrop, .sales-dossier-overlay, .salary-slip-modal-backdrop, .voucher-modal-backdrop, .voucher-modal-overlay, .receipt-voucher-dialog, .modal-backdrop-custom, .dossier-modal-container, .modal.show, [class*="-modal-backdrop"], [class*="-overlay"]').first();
      
      const isVisible = (await modal.count() > 0) && (await modal.isVisible());
      console.log(`Tab ${t.tabId}: Pop card visible = ${isVisible}`);

      if (isVisible) {
        // Screen screenshot
        const screenPath = path.join(ARTIFACT_DIR, `final_popcard_${t.tabId}.png`);
        await page.screenshot({ path: screenPath });

        // Emulate print
        await page.emulateMedia({ media: 'print' });
        const printPath = path.join(ARTIFACT_DIR, `final_print_${t.tabId}.png`);
        await page.screenshot({ path: printPath });

        // Check for dark elements in print
        const darkCheck = await page.evaluate(() => {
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
          return { darkCount, darkDetails };
        });

        console.log(`Tab ${t.tabId} print dark elements:`, darkCheck.darkCount);
        summary.push({ tab: t.tabId, status: 'PASS', darkCount: darkCheck.darkCount, darks: darkCheck.darkDetails });

        // Return to screen media
        await page.emulateMedia({ media: 'screen' });

        // Close modal
        try {
          const closeBtn = page.locator(t.closeSelector).first();
          if (await closeBtn.count() > 0 && await closeBtn.isVisible()) {
            await closeBtn.click({ timeout: 1000 });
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
