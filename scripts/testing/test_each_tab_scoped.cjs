const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/2557b935-b931-43d0-8dde-23906e583f59';

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log('1. Navigating to http://127.0.0.1:4300...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1500);

  const userField = await page.$('#username');
  if (userField) {
    console.log('2. Logging in as SUPER_ADMIN...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 30000 });
    await page.waitForTimeout(1500);
  }

  const tabs = [
    'production',
    'vendors',
    'sales',
    'dispatch',
    'raw-materials',
    'expenses',
    'payments',
    'invoices',
    'parties',
    'transports',
    'drivers',
    'inventory',
    'bank',
    'salaries',
    'employees'
  ];

  const results = {};

  for (const tab of tabs) {
    console.log(`\n=== Testing Tab: ${tab} ===`);
    const tabSelector = `[data-tab="${tab}"]`;
    const tabBtn = page.locator(tabSelector).first();
    if (await tabBtn.count()) {
      await tabBtn.click({ force: true });
      await page.waitForTimeout(1200);

      const tabInfo = await page.evaluate((t) => {
        // Find visible active tab container
        const activeContainer = document.querySelector(`.tab-active-view, app-${t}:not([hidden]), [data-tab-content="${t}"]:not([hidden])`) || document.body;
        
        // Find visible table
        const table = activeContainer.querySelector('table');
        const thActions = activeContainer.querySelector('table thead th.th-actions, table thead th.actions-col, table thead th.col-actions, table thead th.table-action-col, table thead th:last-child');
        
        // Find first data row actions
        const firstRow = activeContainer.querySelector('table tbody tr.table-data-row, table tbody tr:not(.empty-state-row):not(:empty)');
        let tdActions = null;
        let actionButtons = [];
        if (firstRow) {
          tdActions = firstRow.querySelector('td.td-actions, td.actions-col, td.col-actions, td.cell-actions, td.table-action-col, td:last-child');
          if (tdActions) {
            const btns = Array.from(tdActions.querySelectorAll('button:not(.btn-link):not(.btn-text)'));
            actionButtons = btns.map(b => {
              const cs = window.getComputedStyle(b);
              return {
                class: b.className,
                title: b.getAttribute('title') || b.getAttribute('aria-label') || '',
                w: cs.width,
                h: cs.height,
                bg: cs.backgroundColor,
                color: cs.color,
                radius: cs.borderRadius,
                margin: cs.margin
              };
            });
          }
        }

        // Check footer
        const footer = activeContainer.querySelector('.erp-table-footer, .table-pagination, .table-pagination-footer');
        let footerInfo = null;
        if (footer) {
          const cs = window.getComputedStyle(footer);
          const p = footer.parentElement;
          const pcs = p ? window.getComputedStyle(p) : null;
          footerInfo = {
            found: true,
            height: cs.height,
            border: cs.border,
            bg: cs.backgroundColor,
            radius: cs.borderRadius,
            margin: cs.margin,
            parentClass: p ? p.className : null,
            parentBorder: pcs ? pcs.border : null,
            parentBg: pcs ? pcs.backgroundColor : null
          };
        }

        const thCs = thActions ? window.getComputedStyle(thActions) : null;
        const tdCs = tdActions ? window.getComputedStyle(tdActions) : null;

        return {
          tab: t,
          hasTable: !!table,
          thAlign: thCs ? thCs.textAlign : null,
          tdAlign: tdCs ? tdCs.textAlign : null,
          buttonsCount: actionButtons.length,
          buttons: actionButtons,
          footerInfo
        };
      }, tab);

      results[tab] = tabInfo;

      // Scroll to bottom and snap screenshot
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(400);

      const snapPath = path.join(ARTIFACT_DIR, `snap_scoped_${tab}.png`);
      await page.screenshot({ path: snapPath });
      console.log(`Saved screenshot: ${snapPath}`);
    } else {
      console.log(`Tab ${tab} not found!`);
    }
  }

  console.log('\n================ COMPLETE SCOPED REPORT ================');
  console.log(JSON.stringify(results, null, 2));

  await browser.close();
})();
