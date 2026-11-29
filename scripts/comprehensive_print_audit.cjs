const fs = require('fs');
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
  await page.waitForTimeout(800);

  const userField = page.locator('#username');
  if (await userField.count() > 0) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForTimeout(1200);
  }

  const tabsToCheck = [
    { id: 'dispatch', nav: 'Dispatch', selector: 'app-dispatch' },
    { id: 'vendors', nav: 'Vendors', selector: 'app-vendors' },
    { id: 'transports', nav: 'Transport', selector: 'app-transports' },
    { id: 'invoices', nav: 'Invoices', selector: 'app-invoices' },
    { id: 'raw-materials', nav: 'Raw Materials', selector: 'app-raw-materials' },
    { id: 'sales', nav: 'Sales', selector: 'app-sales' },
    { id: 'payments', nav: 'Payments', selector: 'app-payments' },
    { id: 'salaries', nav: 'Salaries', selector: 'app-salaries' },
    { id: 'production', nav: 'Production', selector: 'app-production' },
    { id: 'party', nav: 'Parties', selector: 'app-party' },
    { id: 'bank', nav: 'Bank', selector: 'app-bank' },
    { id: 'expenses', nav: 'Expenses', selector: 'app-expenses' }
  ];

  const results = [];

  for (const t of tabsToCheck) {
    try {
      const navItem = page.locator('.nav-item, .nav-link, li, a').filter({ hasText: new RegExp('^' + t.nav + '$', 'i') }).first();
      if (await navItem.count() === 0) {
        console.log(`Tab ${t.id}: Nav item not found`);
        continue;
      }
      await navItem.click();
      await page.waitForTimeout(1000);

      // Look for view/inspect/dossier button in table
      const viewButtons = page.locator(`${t.selector} tbody td button`);
      const count = await viewButtons.count();
      console.log(`Tab ${t.id}: found ${count} action buttons in table`);
      
      let openedModal = false;
      for (let i = 0; i < Math.min(count, 5); i++) {
        const btn = viewButtons.nth(i);
        const title = (await btn.getAttribute('title')) || '';
        const aria = (await btn.getAttribute('aria-label')) || '';
        const text = (await btn.innerText()) || '';
        const cls = (await btn.getAttribute('class')) || '';

        if (title.toLowerCase().includes('view') || title.toLowerCase().includes('inspect') || 
            title.toLowerCase().includes('dossier') || title.toLowerCase().includes('challan') ||
            title.toLowerCase().includes('slip') || title.toLowerCase().includes('invoice') ||
            cls.includes('btn-view') || cls.includes('btn-inspect') || text.toLowerCase().includes('view')) {
          await btn.click();
          await page.waitForTimeout(800);
          openedModal = true;
          break;
        }
      }

      if (!openedModal && count > 0) {
        await viewButtons.first().click();
        await page.waitForTimeout(800);
      }

      const modal = page.locator('.dossier-modal-backdrop, .dispatch-dossier-overlay, .waybill-modal-backdrop, .invoice-modal-overlay, .grn-voucher-backdrop, .sales-dossier-overlay, .salary-slip-modal-backdrop, .voucher-modal-backdrop, .modal.show, [class*="-modal-backdrop"], [class*="-overlay"]').first();
      
      const modalVisible = (await modal.count() > 0) && (await modal.isVisible());
      console.log(`Tab ${t.id}: Modal visible = ${modalVisible}`);

      if (modalVisible) {
        // Take screen popcard screenshot
        await page.screenshot({ path: `scripts/audit_screen_${t.id}.png` });
        
        // Emulate print
        await page.emulateMedia({ media: 'print' });
        await page.screenshot({ path: `scripts/audit_print_${t.id}.png` });

        // Check for dark elements in print
        const darks = await page.evaluate(() => {
          const els = Array.from(document.querySelectorAll('*'));
          const darkList = [];
          for (const el of els) {
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
            const bg = style.backgroundColor;
            const rect = el.getBoundingClientRect();
            if (rect.width > 30 && rect.height > 20) {
              const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
              if (m) {
                const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3]);
                if (r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                  darkList.push({ tag: el.tagName, class: el.className, bg, w: Math.round(rect.width), h: Math.round(rect.height), top: Math.round(rect.top) });
                }
              }
            }
          }
          return darkList;
        });

        console.log(`Tab ${t.id} print dark elements:`, darks);
        results.push({ id: t.id, modalVisible: true, darkCount: darks.length, darks });

        // Reset to screen media
        await page.emulateMedia({ media: 'screen' });

        // Close modal
        const closeBtn = page.locator('.drawer-close-btn, .btn-close-modal, .modal-close-btn, button[aria-label="Close"]').first();
        if (await closeBtn.count() > 0 && await closeBtn.isVisible()) {
          await closeBtn.click();
          await page.waitForTimeout(400);
        } else {
          await page.keyboard.press('Escape');
          await page.waitForTimeout(400);
        }
      } else {
        results.push({ id: t.id, modalVisible: false });
      }
    } catch (err) {
      console.error(`Error testing ${t.id}:`, err.message);
    }
  }

  await browser.close();
  console.log('=== AUDIT RESULTS SUMMARY ===');
  console.log(JSON.stringify(results, null, 2));
})();
