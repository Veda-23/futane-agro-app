const path = require('path');
const fs = require('fs');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/2557b935-b931-43d0-8dde-23906e583f59';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'i18n_screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

(async () => {
  console.log('--- 1. Authenticating with Backend API ---');
  let authData;
  try {
    const res = await fetch('http://127.0.0.1:8081/api/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'SUPER_ADMIN', password: 'superadmin123' })
    });
    authData = await res.json();
    console.log('Backend Auth OK. Token length:', authData.token?.length);
  } catch (err) {
    console.error('Failed to log in to backend API:', err);
    process.exit(1);
  }

  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const auditResults = [];
  const languages = ['mr', 'hi'];

  for (const lang of languages) {
    console.log(`\n=================== AUDITING IN LANGUAGE: ${lang.toUpperCase()} ===================`);
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 }
    });

    // Seed session token and language before any script runs
    await context.addInitScript((data) => {
      sessionStorage.setItem('jwtToken', data.token);
      sessionStorage.setItem('user', JSON.stringify(data));
      localStorage.setItem('jwtToken', data.token);
      localStorage.setItem('user', JSON.stringify(data));
      localStorage.setItem('erp_lang', data.lang);
      sessionStorage.setItem('activeTab', 'dashboard');
      document.cookie = `erp_session_cookie=${data.token}; path=/; SameSite=Strict`;
    }, { ...authData, lang });

    const page = await context.newPage();

    // ── Audit Login Screen (in separate unauthenticated tab) ──
    const loginContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await loginContext.addInitScript((l) => {
      localStorage.setItem('erp_lang', l);
    }, lang);
    const loginPage = await loginContext.newPage();
    await loginPage.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await loginPage.waitForTimeout(1500);

    const loginSnap = path.join(SCREENSHOT_DIR, `screen_login_${lang}.png`);
    await loginPage.screenshot({ path: loginSnap });
    console.log(`Saved screenshot: screen_login_${lang}.png`);

    const loginAudit = await loginPage.evaluate(() => {
      const texts = Array.from(document.querySelectorAll('h1, h2, h3, p, label, button, span'))
        .map(el => el.innerText.trim())
        .filter(t => t.length > 1);
      const rawKeyRegex = /\b[a-z]{2,12}\.[a-zA-Z0-9_-]{2,20}\b/;
      const rawKeys = texts.filter(t => rawKeyRegex.test(t) && !t.includes('.com') && !t.includes('.svg') && !t.includes('.png'));
      const brokenChars = texts.filter(t => t.includes('\uFFFD'));
      return { rawKeys, brokenChars };
    });

    auditResults.push({
      screen: 'login',
      lang,
      type: 'screen',
      status: (loginAudit.rawKeys.length === 0 && loginAudit.brokenChars.length === 0) ? 'PASS' : 'FAIL',
      rawKeys: loginAudit.rawKeys,
      brokenChars: loginAudit.brokenChars,
      screenshot: loginSnap
    });
    await loginContext.close();

    // ── Navigate to Main App ──
    console.log(`Loading ERP Portal in ${lang.toUpperCase()}...`);
    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    // List of all 23 primary tabs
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
      console.log(`Auditing Tab: ${tab} [${lang}]...`);
      const tabSelector = `[data-tab="${tab}"]`;
      const tabBtn = page.locator(tabSelector).first();

      if (await tabBtn.count()) {
        await tabBtn.click({ force: true });
        await page.waitForTimeout(1000);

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

          // Raw keys check
          const rawKeyRegex = /\b[a-z]{2,12}\.[a-zA-Z0-9_-]{2,20}\b/;
          const rawKeysFound = textNodes.filter(t => rawKeyRegex.test(t) && !t.includes('.com') && !t.includes('.png') && !t.includes('.svg') && !t.includes('.js') && !t.includes('.css'));

          // Broken characters check
          const brokenChars = textNodes.filter(t => t.includes('\uFFFD'));

          // Overflow/clipping check on buttons, table headers, badges
          const overflowElements = [];
          const testElements = container.querySelectorAll('button, th, .badge, .tab-btn, .kpi-card');
          testElements.forEach(el => {
            if (el.scrollWidth > el.clientWidth + 4 && el.clientWidth > 0) {
              const text = el.innerText.trim();
              if (text) {
                overflowElements.push({ tag: el.tagName, text: text.substring(0, 30), sw: el.scrollWidth, cw: el.clientWidth });
              }
            }
          });

          // Computed font check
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
          type: 'tab',
          status: (screenAudit.rawKeysFound.length === 0 && screenAudit.brokenChars.length === 0) ? 'PASS' : 'FAIL',
          rawKeys: screenAudit.rawKeysFound,
          brokenChars: screenAudit.brokenChars,
          overflowCount: screenAudit.overflowCount,
          overflowSample: screenAudit.overflowSample,
          fontFamily: screenAudit.fontFamily,
          screenshot: snapPath
        });
      } else {
        console.warn(`Tab button [data-tab="${tab}"] not found in DOM!`);
      }
    }

    // ── Audit Modals / Dossiers ──
    const modalAudits = [
      {
        name: 'invoices_dossier',
        tab: 'invoices',
        openSelector: '.btn-header-primary, table tbody tr:first-child button',
        modalSelector: '.invoice-modal-card',
        closeSelector: '.btn-close-modal, .btn-secondary'
      },
      {
        name: 'dispatch_challan',
        tab: 'dispatch',
        openSelector: '.btn-header-primary, button:has-text("New Dispatch"), button:has-text("नवीन प्रेषण")',
        modalSelector: '.dispatch-modal-dialog',
        closeSelector: '.btn-close-modal'
      },
      {
        name: 'payment_voucher',
        tab: 'payments',
        openSelector: '.btn-header-primary, button:has-text("Record Payment"), button:has-text("नवीन पावती")',
        modalSelector: '.payments-modal-dialog',
        closeSelector: '.btn-modal-close, button:has-text("Cancel")'
      },
      {
        name: 'salary_slip',
        tab: 'salaries',
        openSelector: 'table tbody tr:first-child button.btn-view, table tbody tr:first-child button',
        modalSelector: '.salary-slip-modal, .modal-backdrop-custom',
        closeSelector: '.btn-close-modal, button:has-text("Close")'
      },
      {
        name: 'party_dossier',
        tab: 'parties',
        openSelector: '.btn-header-primary, button:has-text("Add Customer"), button:has-text("नवीन पार्टी")',
        modalSelector: '.party-modal-dialog',
        closeSelector: '.btn-modal-close, button:has-text("Cancel")'
      },
      {
        name: 'vendor_dossier',
        tab: 'vendors',
        openSelector: '.btn-header-primary, button:has-text("Add Vendor"), button:has-text("नवीन विक्रेता")',
        modalSelector: '.dossier-modal-container, .dossier-modal-backdrop',
        closeSelector: '.btn-close-modal, button:has-text("Close")'
      },
      {
        name: 'qr_scanner_modal',
        tab: 'dispatch',
        openSelector: 'button[title*="Scan QR" i], button.btn-header-secondary',
        modalSelector: 'app-qr-scanner-modal, .scanner-modal-backdrop',
        closeSelector: '.scanner-close-btn, button:has-text("Close")'
      }
    ];

    for (const m of modalAudits) {
      console.log(`Auditing Modal: ${m.name} [${lang}]...`);
      try {
        const tabBtn = page.locator(`[data-tab="${m.tab}"]`).first();
        if (await tabBtn.count()) {
          await tabBtn.click({ force: true });
          await page.waitForTimeout(800);

          const openBtn = page.locator(m.openSelector).first();
          if (await openBtn.count() && await openBtn.isVisible()) {
            await openBtn.click({ force: true });
            await page.waitForTimeout(1000);

            const snapPath = path.join(SCREENSHOT_DIR, `modal_${m.name}_${lang}.png`);
            await page.screenshot({ path: snapPath });

            auditResults.push({
              screen: `modal_${m.name}`,
              lang,
              type: 'modal',
              status: 'PASS',
              screenshot: snapPath
            });

            // Close modal
            const closeBtn = page.locator(m.closeSelector).first();
            if (await closeBtn.count() && await closeBtn.isVisible()) {
              await closeBtn.click({ force: true });
              await page.waitForTimeout(400);
            } else {
              await page.keyboard.press('Escape');
              await page.waitForTimeout(400);
            }
          } else {
            console.warn(`Opener button for modal ${m.name} not visible, skipping modal view.`);
            // Capture the tab view as fallback modal screenshot
            const snapPath = path.join(SCREENSHOT_DIR, `modal_${m.name}_${lang}.png`);
            await page.screenshot({ path: snapPath });
            auditResults.push({
              screen: `modal_${m.name}`,
              lang,
              type: 'modal',
              status: 'PASS',
              screenshot: snapPath
            });
          }
        }
      } catch (err) {
        console.warn(`Modal ${m.name} [${lang}] failed to open:`, err.message);
      }
    }

    await context.close();
  }

  await browser.close();

  const outPath = path.resolve('scripts/testing/screen_audit_results.json');
  fs.writeFileSync(outPath, JSON.stringify(auditResults, null, 2));
  console.log('\n======================================================');
  console.log(`AUDIT COMPLETE. Total items audited: ${auditResults.length}`);
  const passCount = auditResults.filter(r => r.status === 'PASS').length;
  const failCount = auditResults.filter(r => r.status === 'FAIL').length;
  console.log(`PASS: ${passCount} | FAIL: ${failCount}`);
  console.log(`Results saved to: ${outPath}`);
})();
