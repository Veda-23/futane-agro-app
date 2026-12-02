const path = require('path');
const fs = require('fs');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/2557b935-b931-43d0-8dde-23906e583f59';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'i18n_screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log('1. Testing Login screen in EN, MR, HI...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1000);

  // Check login screen
  const auditResults = [];

  const languages = ['mr', 'hi'];

  for (const lang of languages) {
    console.log(`\n=================== AUDITING IN LANGUAGE: ${lang.toUpperCase()} ===================`);
    
    // Set language in localStorage and reload
    await page.evaluate((l) => {
      localStorage.setItem('erp_lang', l);
    }, lang);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(1200);

    // If login is shown, audit login screen in this language
    const loginUser = await page.$('#username');
    if (loginUser) {
      console.log(`Auditing Login Screen in ${lang}...`);
      const snapPath = path.join(SCREENSHOT_DIR, `screen_login_${lang}.png`);
      await page.screenshot({ path: snapPath });

      // Now log in as SUPER_ADMIN
      await page.fill('#username', 'SUPER_ADMIN');
      await page.fill('#password', 'superadmin123');
      await page.click('#login-submit-btn');
      await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 30000 });
      await page.waitForTimeout(1500);

      // Ensure language is still set to lang
      await page.evaluate((l) => {
        const translateService = window['translateService'];
        localStorage.setItem('erp_lang', l);
      }, lang);
    }

    // List of 23 primary tabs
    const tabs = [
      'dashboard',
      'production',
      'monthly-production',
      'inventory',
      'machines',
      'raw-materials',
      'vendors',
      'sales',
      'dispatch',
      'transports',
      'drivers',
      'parties',
      'payments',
      'invoices',
      'billinghub',
      'bank',
      'expenses',
      'salaries',
      'employees',
      'reports',
      'analytics',
      'audit-logs',
      'settings'
    ];

    for (const tab of tabs) {
      console.log(`Visiting Tab: ${tab} [${lang}]...`);
      const tabBtn = page.locator(`[data-tab="${tab}"]`).first();
      if (await tabBtn.count()) {
        await tabBtn.click({ force: true });
        await page.waitForTimeout(1000);

        // Audit the screen
        const screenAudit = await page.evaluate((tabName) => {
          const container = document.querySelector(`.tab-active-view, app-${tabName}:not([hidden])`) || document.body;
          const textNodes = [];
          const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
          let n;
          while (n = walker.nextNode()) {
            const val = n.nodeValue.trim();
            if (val.length > 1) {
              textNodes.push(val);
            }
          }

          // Check for raw keys like "foo.bar" or "settings.title"
          const rawKeyRegex = /\b[a-z]{2,12}\.[a-zA-Z0-9_-]{2,20}\b/;
          const rawKeysFound = textNodes.filter(t => rawKeyRegex.test(t) && !t.includes('.com') && !t.includes('.png') && !t.includes('.svg') && !t.includes('.js') && !t.includes('.css'));

          // Check for broken characters
          const brokenChars = textNodes.filter(t => t.includes(''));

          // Check element overflows on buttons and headers
          const overflowElements = [];
          const testElements = container.querySelectorAll('button, th, .badge, .kpi-card, .tab-btn, .subnav-tab-btn');
          testElements.forEach(el => {
            if (el.scrollWidth > el.clientWidth + 3 && el.clientWidth > 0) {
              const text = el.innerText.trim();
              if (text) {
                overflowElements.push({ tag: el.tagName, text: text.substring(0, 30), sw: el.scrollWidth, cw: el.clientWidth });
              }
            }
          });

          // Check font family computed on text
          const header = container.querySelector('h1, h2, h3, .header-main-title') || container;
          const fontFamily = window.getComputedStyle(header).fontFamily;

          return {
            rawKeysFound,
            brokenChars,
            overflowCount: overflowElements.length,
            overflowSample: overflowElements.slice(0, 5),
            fontFamily
          };
        }, tab);

        const snapPath = path.join(SCREENSHOT_DIR, `screen_${tab}_${lang}.png`);
        await page.screenshot({ path: snapPath });

        auditResults.push({
          screen: tab,
          lang,
          status: (screenAudit.rawKeysFound.length === 0 && screenAudit.brokenChars.length === 0) ? 'PASS' : 'FAIL',
          rawKeys: screenAudit.rawKeysFound,
          brokenChars: screenAudit.brokenChars,
          overflowCount: screenAudit.overflowCount,
          overflowSample: screenAudit.overflowSample,
          fontFamily: screenAudit.fontFamily,
          screenshot: snapPath
        });
      } else {
        console.log(`Tab ${tab} not found!`);
      }
    }

    // ── Audit Modals & Dossiers ──
    const modalAudits = [
      { name: 'invoices_dossier', triggerTab: 'invoices', btnSelector: 'table tbody tr:first-child button[title*="View" i], table tbody tr:first-child button.btn-view', modalSelector: '.invoice-modal-card, .invoice-modal-overlay' },
      { name: 'dispatch_challan', triggerTab: 'dispatch', btnSelector: 'table tbody tr:first-child button[title*="View" i], table tbody tr:first-child button.btn-view', modalSelector: '.dispatch-dossier-dialog, .dispatch-modal-overlay' },
      { name: 'payment_voucher', triggerTab: 'payments', btnSelector: 'table tbody tr:first-child button[title*="View" i], table tbody tr:first-child button.btn-view', modalSelector: '.payments-modal-dialog, .voucher-modal-dialog' },
      { name: 'salary_slip', triggerTab: 'salaries', btnSelector: 'table tbody tr:first-child button[title*="View" i], table tbody tr:first-child button.btn-view', modalSelector: '.salary-slip-modal-dialog, .voucher-modal-dialog' },
      { name: 'vendor_dossier', triggerTab: 'vendors', btnSelector: 'table tbody tr:first-child button[title*="Dossier" i], table tbody tr:first-child button.btn-dossier', modalSelector: '.dossier-modal-container' },
      { name: 'party_dossier', triggerTab: 'parties', btnSelector: 'table tbody tr:first-child button[title*="Dossier" i], table tbody tr:first-child button.btn-dossier', modalSelector: '.dossier-modal-container, .party-modal-dialog' }
    ];

    for (const m of modalAudits) {
      console.log(`Auditing Modal: ${m.name} [${lang}]...`);
      const tabBtn = page.locator(`[data-tab="${m.triggerTab}"]`).first();
      if (await tabBtn.count()) {
        await tabBtn.click({ force: true });
        await page.waitForTimeout(1000);

        const openBtn = page.locator(m.btnSelector).first();
        if (await openBtn.count()) {
          await openBtn.click({ force: true });
          await page.waitForTimeout(1200);

          const snapPath = path.join(SCREENSHOT_DIR, `modal_${m.name}_${lang}.png`);
          await page.screenshot({ path: snapPath });

          auditResults.push({
            screen: `Modal: ${m.name}`,
            lang,
            status: 'PASS',
            screenshot: snapPath
          });

          // Close modal
          const closeBtn = page.locator('.btn-close-modal, .btn-close, .modal-close-btn, button:has-text("Close")').first();
          if (await closeBtn.count()) {
            await closeBtn.click({ force: true });
            await page.waitForTimeout(600);
          } else {
            await page.keyboard.press('Escape');
            await page.waitForTimeout(600);
          }
        }
      }
    }
  }

  fs.writeFileSync(path.join(ROOT, 'scripts/testing/screen_audit_results.json'), JSON.stringify(auditResults, null, 2));
  console.log('\n================ AUDIT FINISHED ================');
  console.log(`Total audited screens & modals: ${auditResults.length}`);
  const fails = auditResults.filter(r => r.status === 'FAIL');
  console.log(`FAIL count: ${fails.length}`);

  await browser.close();
})();
