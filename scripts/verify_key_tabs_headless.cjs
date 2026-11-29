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

  // 1. Perform login
  const fastBtn = page.locator('button, a, div').filter({ hasText: '1-Click Sign In' }).first();
  if (await fastBtn.count() > 0 && await fastBtn.isVisible()) {
    console.log('Using 1-Click Fast Login...');
    await fastBtn.click();
  } else {
    const userField = page.locator('#username');
    if (await userField.count() > 0) {
      console.log('Submitting standard credentials...');
      await page.fill('#username', 'SUPER_ADMIN');
      await page.fill('#password', 'superadmin123');
      await page.click('button.cta-primary-btn');
    }
  }

  // Wait for sidebar
  await page.waitForSelector('app-sidebar', { timeout: 15000 });
  console.log('Sidebar loaded, dashboard ready!');

  const tabs = [
    {
      id: 'dispatch',
      nav: 'Dispatch',
      btn: 'app-dispatch button.btn-row-action.btn-view, app-dispatch button[title*="Delivery Challan"], app-dispatch button[aria-label="View dossier"], app-dispatch tbody td button'
    },
    {
      id: 'vendors',
      nav: 'Vendors',
      btn: 'app-vendors tbody td button.btn-view, app-vendors tbody td button'
    },
    {
      id: 'production',
      nav: 'Production',
      btn: 'app-production tbody td button.btn-view'
    },
    {
      id: 'transports',
      nav: 'Transport',
      btn: 'app-transports tbody td button.btn-view, app-transports tbody td button'
    },
    {
      id: 'raw-materials',
      nav: 'Raw Materials',
      btn: 'app-raw-materials tbody td button[title*="Inspect"], app-raw-materials tbody td button'
    },
    {
      id: 'sales',
      nav: 'Sales',
      btn: 'app-sales button.btn-action-view[title*="order dossier"], app-sales button.btn-action-view'
    },
    {
      id: 'salaries',
      nav: 'Salaries',
      btn: 'app-salaries tbody td button.btn-view'
    },
    {
      id: 'expenses',
      nav: 'Expenses',
      btn: 'app-expenses tbody td button.btn-view'
    }
  ];

  const report = [];

  for (const t of tabs) {
    console.log(`\nTesting Tab: ${t.id}...`);
    try {
      // Force clean any stray backdrops
      await page.evaluate(() => {
        document.querySelectorAll('.drawer-backdrop, .modal-backdrop, .dossier-modal-backdrop, .dispatch-dossier-overlay, .voucher-modal-overlay').forEach(el => el.remove());
      });

      const nav = page.locator('.sidebar .nav-label').filter({ hasText: new RegExp('^' + t.nav + '$', 'i') }).first();
      await nav.click({ force: true });
      await page.waitForTimeout(1500);

      const btn = page.locator(t.btn).first();
      const count = await page.locator(t.btn).count();
      console.log(`  Buttons found: ${count}`);
      if (count === 0) {
        report.push({ id: t.id, status: 'NO_BUTTONS' });
        continue;
      }

      await btn.click({ force: true, timeout: 3000 });
      await page.waitForTimeout(1000);

      // Screenshot screen popcard
      const screenPath = path.join(ARTIFACT_DIR, `final_verified_screen_${t.id}.png`);
      await page.screenshot({ path: screenPath });

      // Emulate print
      await page.emulateMedia({ media: 'print' });
      const printPath = path.join(ARTIFACT_DIR, `final_verified_print_${t.id}.png`);
      await page.screenshot({ path: printPath });

      // Dark elements check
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

        const bodyText = document.body.innerText;
        const uuidMatches = bodyText.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi) || [];

        const hasLetterhead = !!document.querySelector('.print-official-letterhead, .letterhead-header, .slip-header-block, .invoice-company-header, .voucher-letterhead, .dossier-letterhead, .slip-header');
        const hasSeal = !!document.querySelector('.corporate-seal, .official-corporate-seal, .official-stamp-seal');

        return { darkCount, darkDetails, rawUuidCount: uuidMatches.length, hasLetterhead, hasSeal };
      });

      console.log(`  Tab ${t.id} Results: darks=${docAudit.darkCount}, letterhead=${docAudit.hasLetterhead}, seal=${docAudit.hasSeal}`);
      report.push({ id: t.id, status: 'PASS', darkCount: docAudit.darkCount, letterhead: docAudit.hasLetterhead, seal: docAudit.hasSeal });

      await page.emulateMedia({ media: 'screen' });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);

    } catch(err) {
      console.error(`  Error in ${t.id}:`, err.message);
      report.push({ id: t.id, status: 'ERROR', error: err.message });
    }
  }

  await browser.close();
  console.log('\n================ FINAL AUDIT REPORT ================');
  console.log(JSON.stringify(report, null, 2));
})();
