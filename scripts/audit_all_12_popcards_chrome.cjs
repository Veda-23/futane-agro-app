const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

const TABS = [
  {
    tabId: 'vendors',
    btnSelector: 'app-vendors tbody td button.btn-view:visible, app-vendors tbody td button[title*="Dossier"]:visible, app-vendors tbody td button:visible',
    dialogSelector: '.dossier-modal-backdrop > div, .dossier-modal-container, .vendor-modal-dialog, .dossier-modal-dialog, [role="dialog"]',
    closeSelector: '.drawer-close-btn, .btn-close-modal, .btn-dossier-close'
  },
  {
    tabId: 'dispatch',
    btnSelector: 'button[title*="Delivery Challan"]:visible, app-dispatch tbody td button.btn-view:visible',
    dialogSelector: '.dispatch-dossier-dialog, .dispatch-modal-dialog',
    closeSelector: '.btn-close-modal, .drawer-close-btn'
  },
  {
    tabId: 'transports',
    btnSelector: 'app-transports tbody td button.btn-view:visible, app-transports tbody td button[title*="Waybill"]:visible',
    dialogSelector: '.waybill-modal-dialog, [role="dialog"]',
    closeSelector: '.btn-close-modal'
  },
  {
    tabId: 'invoices',
    btnSelector: 'app-invoices tbody td button.btn-view:visible, app-invoices span.invoice-no-pill:visible',
    dialogSelector: '.invoice-modal-card, [role="dialog"]',
    closeSelector: '.modal-close-btn, .btn-close-modal'
  },
  {
    tabId: 'raw-materials',
    btnSelector: 'app-raw-materials tbody td button[title*="Inspect"]:visible, app-raw-materials tbody td button.btn-view:visible',
    dialogSelector: '.grn-voucher-dialog, [role="dialog"]',
    closeSelector: '.drawer-close-btn, .btn-close-modal'
  },
  {
    tabId: 'sales',
    btnSelector: 'app-sales tbody td button[title*="Dossier"]:visible, app-sales tbody td button[title*="Invoice"]:visible, app-sales tbody td button.btn-action-view:visible',
    dialogSelector: '.sales-dossier-dialog, .sales-dossier-modal, .sales-drawer, [role="dialog"]',
    closeSelector: '.btn-close-modal, .drawer-close-btn'
  },
  {
    tabId: 'payments',
    btnSelector: 'app-payments button.voucher-ref-link:visible, app-payments tbody td button.btn-action-view:visible, app-payments tbody td button[title*="Receipt"]:visible',
    dialogSelector: '.receipt-voucher-dialog, .voucher-modal-dialog, .voucher-modal-container, [role="dialog"]',
    closeSelector: '.btn-close-modal, .drawer-close-btn'
  },
  {
    tabId: 'salaries',
    btnSelector: 'app-salaries tbody td button.btn-view:visible',
    dialogSelector: '.modal-dialog-voucher, .salary-slip-modal-dialog, [role="dialog"]',
    closeSelector: '.btn-close-modal, .btn-secondary'
  },
  {
    tabId: 'bank',
    btnSelector: 'app-bank tbody td button.btn-view:visible',
    dialogSelector: '.voucher-modal-container, .voucher-modal-dialog, [role="dialog"]',
    closeSelector: '.btn-voucher-close, .btn-close-modal'
  },
  {
    tabId: 'expenses',
    btnSelector: 'app-expenses tbody td button.btn-view:visible',
    dialogSelector: '.voucher-modal-dialog, .dossier-voucher-dialog, [role="dialog"]',
    closeSelector: 'app-expenses .dossier-top-bar button[title="Close"], .btn-close-modal'
  },
  {
    tabId: 'production',
    btnSelector: 'app-production tbody td button.btn-view:visible',
    dialogSelector: '.production-modal-dialog, .dossier-modal-container, [role="dialog"]',
    closeSelector: '.btn-dossier-close, .btn-close-modal'
  },
  {
    tabId: 'parties',
    btnSelector: 'app-party tbody td button.btn-view:visible, app-party tbody td button[title*="Dossier"]:visible',
    dialogSelector: '.party-modal-dialog, .dossier-modal-container, [role="dialog"]',
    closeSelector: '.btn-dossier-close, .btn-close-modal'
  }
];

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1500);

  if (await page.$('#username')) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn', { force: true });
    await page.waitForSelector('.sidebar [data-tab]', { timeout: 60000 });
    await page.waitForTimeout(1500);
  }

  const results = [];

  for (const t of TABS) {
    try {
      await page.locator(`[data-tab="${t.tabId}"]`).first().click({ force: true });
      await page.waitForTimeout(1200);

      const btn = page.locator(t.btnSelector).first();
      await btn.waitFor({ state: 'visible', timeout: 20000 });
      await btn.click({ force: true });
      await page.waitForTimeout(800);

      const screenshotPath = path.join(ARTIFACT_DIR, `chrome_popcard_${t.tabId}.png`);
      await page.screenshot({ path: screenshotPath });

      const metrics = await page.evaluate((sel) => {
        const candidates = Array.from(document.querySelectorAll(sel));
        const dg = candidates.find(el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 200 && r.height > 150 && s.display !== 'none' && s.visibility !== 'hidden';
        });
        if (!dg) return { found: false };
        const r = dg.getBoundingClientRect();
        const s = getComputedStyle(dg);
        const parent = dg.parentElement;
        const ps = parent ? getComputedStyle(parent) : null;
        return {
          found: true,
          className: dg.className,
          width: Math.round(r.width),
          height: Math.round(r.height),
          left: Math.round(r.left),
          top: Math.round(r.top),
          offsetX: Math.round(r.left + r.width / 2 - 720),
          offsetY: Math.round(r.top + r.height / 2 - 450),
          borderRadius: s.borderRadius,
          parentBlur: ps ? ps.backdropFilter : 'none',
          parentBg: ps ? ps.backgroundColor : 'none',
          hasCloseBtn: !!dg.querySelector('.btn-close-modal, .drawer-close-btn, .modal-close-btn, .btn-voucher-close, .btn-dossier-close, button[aria-label*="Close"], button[title="Close"]'),
          hasPrintBtn: !!dg.querySelector('button[class*="print"], button:has(i.bi-printer)') || dg.innerText.toLowerCase().includes('print')
        };
      }, t.dialogSelector);

      results.push({ tab: t.tabId, ...metrics });
      console.log(`${t.tabId}:`, JSON.stringify(metrics));

      // Close modal cleanly
      const closeBtn = page.locator(t.closeSelector).first();
      if (await closeBtn.count() > 0 && await closeBtn.isVisible()) {
        await closeBtn.click({ force: true });
      } else {
        await page.keyboard.press('Escape');
      }
      await page.waitForTimeout(400);
    } catch (e) {
      results.push({ tab: t.tabId, found: false, error: e.message.split('\n')[0] });
      console.log(`${t.tabId} ERROR:`, e.message.split('\n')[0]);
      await page.keyboard.press('Escape').catch(() => {});
    }
  }

  console.log('\n=== SUMMARY ===');
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})();
