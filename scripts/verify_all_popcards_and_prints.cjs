const path = require('path');
const fs = require('fs');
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
    await page.click('#login-submit-btn');
    await page.waitForTimeout(1200);
  }

  const tabs = [
    {
      id: 'vendors',
      nav: 'Vendors',
      rowBtn: 'app-vendors tbody td button.btn-view, app-vendors tbody td button[title*="View"], app-vendors tbody td button',
      closeBtn: '.drawer-close-btn, .btn-close-modal'
    },
    {
      id: 'dispatch',
      nav: 'Dispatch',
      rowBtn: 'app-dispatch tbody td button.btn-view, app-dispatch tbody td button[title*="View"], app-dispatch tbody td button',
      closeBtn: '.btn-close-modal, .drawer-close-btn'
    },
    {
      id: 'transports',
      nav: 'Transport',
      rowBtn: 'app-transports tbody td button.btn-view, app-transports tbody td button[title*="View"], app-transports tbody td button',
      closeBtn: '.btn-close-modal'
    },
    {
      id: 'raw-materials',
      nav: 'Raw Materials',
      rowBtn: 'app-raw-materials tbody td button[title*="Inspect"], app-raw-materials tbody td button.btn-view, app-raw-materials tbody td button',
      closeBtn: '.drawer-close-btn, .btn-close-modal'
    },
    {
      id: 'invoices',
      nav: 'Invoices',
      rowBtn: 'app-invoices tbody td button.btn-view, app-invoices tbody td button[title*="View"], app-invoices tbody td button',
      closeBtn: '.modal-close-btn, .btn-close-modal'
    },
    {
      id: 'sales',
      nav: 'Sales',
      rowBtn: 'app-sales tbody td button.btn-view, app-sales tbody td button[title*="View"], app-sales tbody td button',
      closeBtn: '.btn-close-modal, .drawer-close-btn'
    }
  ];

  const results = [];

  for (const t of tabs) {
    console.log(`\nTesting Tab: ${t.id}...`);
    try {
      const navItem = page.locator('.nav-item, li, a').filter({ hasText: new RegExp('^' + t.nav + '$', 'i') }).first();
      await navItem.click();
      await page.waitForTimeout(1000);

      // Open modal
      const btn = page.locator(t.rowBtn).first();
      if (await btn.count() === 0) {
        console.log(`  Row button not found for ${t.id}`);
        continue;
      }
      await btn.click();
      await page.waitForTimeout(800);

      // 1. Capture screen pop card
      const popcardPath = path.join(ARTIFACT_DIR, `verified_popcard_${t.id}.png`);
      await page.screenshot({ path: popcardPath });
      console.log(`  Saved screen pop card: ${popcardPath}`);

      // Check pop card metrics
      const popMetrics = await page.evaluate(() => {
        const dialog = document.querySelector('[class*="-dialog"], [class*="-card"], .modal-dialog-box');
        if (!dialog) return null;
        const rect = dialog.getBoundingClientRect();
        const header = dialog.querySelector('[class*="-header"], [class*="-top-bar"]');
        const iconPod = header ? header.querySelector('[class*="icon"], [class*="pod"], [class*="badge"]') : null;
        const closeBtn = header ? header.querySelector('[class*="close"]') : null;
        const printBtn = dialog.querySelector('button[class*="print"], .btn-primary');
        return {
          dialogWidth: Math.round(rect.width),
          dialogHeight: Math.round(rect.height),
          dialogTop: Math.round(rect.top),
          hasIconPod: !!iconPod,
          hasCloseBtn: !!closeBtn,
          hasPrintBtn: !!printBtn
        };
      });

      // 2. Emulate print mode
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(500);

      // Check dark elements in print mode
      const darkElements = await page.evaluate(() => {
        const list = [];
        document.querySelectorAll('*').forEach(el => {
          const s = window.getComputedStyle(el);
          const isVisible = s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
          if (!isVisible) return;
          const bg = s.backgroundColor;
          const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          if (match) {
            const r = parseInt(match[1]), g = parseInt(match[2]), b = parseInt(match[3]);
            const a = match[4] !== undefined ? parseFloat(match[4]) : 1;
            // Detect dark grey or black elements covering bottom/full-page
            if (a > 0.4 && (r < 70 && g < 70 && b < 70)) {
              const rct = el.getBoundingClientRect();
              if (rct.width > 200 && rct.height > 100) {
                list.push({ tag: el.tagName, cls: el.className, rct: { width: rct.width, height: rct.height, top: rct.top } });
              }
            }
          }
        });
        return list;
      });

      const printImgPath = path.join(ARTIFACT_DIR, `verified_print_${t.id}.png`);
      const printPdfPath = path.join(ARTIFACT_DIR, `verified_print_${t.id}.pdf`);
      await page.screenshot({ path: printImgPath, fullPage: true });
      await page.pdf({ path: printPdfPath, format: 'A4', printBackground: true });
      console.log(`  Saved print preview: ${printImgPath} (dark blocks: ${darkElements.length})`);

      // Switch back to screen mode
      await page.emulateMedia({ media: 'screen' });
      await page.waitForTimeout(300);

      // Close modal
      const closeB = page.locator(t.closeBtn).first();
      if (await closeB.count() > 0) {
        await closeB.click();
      } else {
        await page.keyboard.press('Escape');
      }
      await page.waitForTimeout(500);

      results.push({
        tab: t.id,
        popMetrics,
        darkBlocksInPrint: darkElements.length,
        status: darkElements.length === 0 ? 'PASSED' : 'NEEDS_REVIEW'
      });
    } catch (err) {
      console.error(`  Error testing ${t.id}:`, err.message);
      results.push({ tab: t.id, error: err.message, status: 'FAILED' });
      await page.keyboard.press('Escape');
    }
  }

  console.log('\n=== VERIFICATION SUMMARY ===');
  console.log(JSON.stringify(results, null, 2));

  fs.writeFileSync(path.join(ARTIFACT_DIR, 'parity_and_print_audit_summary.json'), JSON.stringify(results, null, 2));
  await browser.close();
})();
