const path = require('path');
const fs = require('fs');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/2557b935-b931-43d0-8dde-23906e583f59';
const DEVICE_SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'device_screenshots');
if (!fs.existsSync(DEVICE_SCREENSHOT_DIR)) {
  fs.mkdirSync(DEVICE_SCREENSHOT_DIR, { recursive: true });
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
    console.log('Backend Auth OK.');
  } catch (err) {
    console.error('Failed to log in to backend API:', err);
    process.exit(1);
  }

  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const viewports = [
    { name: 'tablet_landscape', width: 1024, height: 768, isMobile: true, hasTouch: true },
    { name: 'tablet_portrait', width: 768, height: 1024, isMobile: true, hasTouch: true },
    { name: 'mobile_phone', width: 412, height: 915, isMobile: true, hasTouch: true }
  ];

  const operationalTabs = [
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
    'settings'
  ];

  const deviceResults = [];

  for (const vp of viewports) {
    console.log(`\n=================== AUDITING VIEWPORT: ${vp.name} (${vp.width}x${vp.height}) ===================`);
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
      deviceScaleFactor: 2
    });

    await context.addInitScript((data) => {
      sessionStorage.setItem('jwtToken', data.token);
      sessionStorage.setItem('user', JSON.stringify(data));
      localStorage.setItem('jwtToken', data.token);
      localStorage.setItem('user', JSON.stringify(data));
      localStorage.setItem('erp_lang', 'mr');
      sessionStorage.setItem('activeTab', 'dashboard');
      document.cookie = `erp_session_cookie=${data.token}; path=/; SameSite=Strict`;
    }, authData);

    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    for (const tab of operationalTabs) {
      console.log(`Auditing Tab on ${vp.name}: ${tab}...`);
      
      // Switch tab via DOM click
      await page.evaluate((tabName) => {
        const btn = document.querySelector(`[data-tab="${tabName}"]`);
        if (btn) {
          btn.click();
        }
      }, tab);

      await page.waitForTimeout(700);

      // Check responsiveness metrics
      const metrics = await page.evaluate((tabName) => {
        const docW = document.documentElement.clientWidth;
        const docScrollW = document.documentElement.scrollWidth;
        const hasPageHScroll = docScrollW > docW + 2;

        // Check form panel vs table layout
        const formPanel = document.querySelector('.form-panel, .erp-form-card, .data-entry-card');
        const tableContainer = document.querySelector('.table-container, .erp-table-scroll, .table-responsive');

        let isStacked = true;
        if (formPanel && tableContainer) {
          const formRect = formPanel.getBoundingClientRect();
          const tableRect = tableContainer.getBoundingClientRect();
          isStacked = tableRect.top >= formRect.top || formRect.width >= docW * 0.85;
        }

        // Check tap targets < 44px
        const interactiveEls = document.querySelectorAll('button:not(.btn-sm):not(.inline-btn), input, select, .mobile-nav-btn');
        const smallTargets = [];
        interactiveEls.forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0 && (r.height < 40 || r.width < 40)) {
            if (!el.closest('.search-kbd-capsule') && !el.closest('.pagination')) {
              smallTargets.push({ tag: el.tagName, text: el.innerText.trim().substring(0, 15), h: Math.round(r.height), w: Math.round(r.width) });
            }
          }
        });

        // Check numeric inputmode
        const numericInputs = document.querySelectorAll('input[type="number"], input[name*="amount" i], input[name*="rate" i], input[name*="phone" i], input[name*="mobile" i], input[name*="qty" i]');
        let missingInputMode = 0;
        numericInputs.forEach(inp => {
          if (!inp.getAttribute('inputmode')) {
            missingInputMode++;
          }
        });

        // Check table horizontal scroll container
        let tableHScrollsOk = true;
        if (tableContainer) {
          const style = window.getComputedStyle(tableContainer);
          tableHScrollsOk = style.overflowX === 'auto' || style.overflowX === 'scroll';
        }

        return {
          hasPageHScroll,
          docW,
          docScrollW,
          isStacked,
          smallTargetCount: smallTargets.length,
          smallTargetSample: smallTargets.slice(0, 3),
          missingInputMode,
          tableHScrollsOk
        };
      }, tab);

      const snapPath = path.join(DEVICE_SCREENSHOT_DIR, `${vp.name}_${tab}.png`);
      await page.screenshot({ path: snapPath });

      deviceResults.push({
        viewport: vp.name,
        dimensions: `${vp.width}x${vp.height}`,
        screen: tab,
        status: (!metrics.hasPageHScroll) ? 'PASS' : 'FAIL',
        hasPageHScroll: metrics.hasPageHScroll,
        docWidth: metrics.docW,
        scrollWidth: metrics.docScrollW,
        isStacked: metrics.isStacked,
        smallTargetCount: metrics.smallTargetCount,
        smallTargetSample: metrics.smallTargetSample,
        missingInputMode: metrics.missingInputMode,
        tableHScrollsOk: metrics.tableHScrollsOk,
        screenshot: snapPath
      });
    }

    await context.close();
  }

  await browser.close();

  const outPath = path.resolve('scripts/testing/device_audit_results.json');
  fs.writeFileSync(outPath, JSON.stringify(deviceResults, null, 2));
  console.log('\n======================================================');
  console.log(`DEVICE AUDIT COMPLETE. Total items audited: ${deviceResults.length}`);
  const passCount = deviceResults.filter(r => r.status === 'PASS').length;
  const failCount = deviceResults.filter(r => r.status === 'FAIL').length;
  console.log(`PASS: ${passCount} | FAIL: ${failCount}`);
  console.log(`Results saved to: ${outPath}`);
})();
