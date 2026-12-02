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
    'sales',
    'dispatch',
    'expenses',
    'production',
    'vendors',
    'raw-materials',
    'payments',
    'inventory',
    'invoices',
    'bank'
  ];

  const report = {};

  for (const tab of tabs) {
    console.log(`\nAuditing Tab: ${tab}...`);
    const tabBtn = page.locator(`[data-tab="${tab}"]`).first();
    if (await tabBtn.count()) {
      await tabBtn.click({ force: true });
      await page.waitForTimeout(1500);

      const audit = await page.evaluate((tName) => {
        // Table element
        const table = document.querySelector('table');
        const thActions = document.querySelector('table thead th.th-actions, table thead th.actions-col, table thead th.col-actions, table thead th.table-action-col, table thead th:last-child');
        const tdActions = document.querySelector('table tbody tr:first-child td.td-actions, table tbody tr:first-child td.actions-col, table tbody tr:first-child td.col-actions, table tbody tr:first-child td.cell-actions, table tbody tr:first-child td:last-child:has(button)');
        
        let rowButtons = [];
        if (tdActions) {
          rowButtons = Array.from(tdActions.querySelectorAll('button:not(.btn-link):not(.btn-text)')).map(b => {
            const cs = window.getComputedStyle(b);
            return {
              cls: b.className,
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

        const footer = document.querySelector('.erp-table-footer, .table-pagination, .table-pagination-footer');
        let footerDetails = null;
        if (footer) {
          const cs = window.getComputedStyle(footer);
          const parentCs = footer.parentElement ? window.getComputedStyle(footer.parentElement) : null;
          footerDetails = {
            height: cs.height,
            bg: cs.backgroundColor,
            border: cs.border,
            radius: cs.borderRadius,
            margin: cs.margin,
            parentTag: footer.parentElement.tagName,
            parentClass: footer.parentElement.className,
            parentBorder: parentCs ? parentCs.border : null,
            parentBg: parentCs ? parentCs.backgroundColor : null
          };
        }

        const tfoot = document.querySelector('table tfoot');
        let tfootDetails = null;
        if (tfoot) {
          const cs = window.getComputedStyle(tfoot);
          const td = tfoot.querySelector('td');
          const tdCs = td ? window.getComputedStyle(td) : null;
          tfootDetails = {
            bg: cs.backgroundColor,
            borderTop: cs.borderTop,
            borderBottom: cs.borderBottom,
            tdBg: tdCs ? tdCs.backgroundColor : null,
            tdBorderBottom: tdCs ? tdCs.borderBottom : null
          };
        }

        const thCs = thActions ? window.getComputedStyle(thActions) : null;
        const tdCs = tdActions ? window.getComputedStyle(tdActions) : null;

        return {
          tab: tName,
          tableFound: !!table,
          thActionsFound: !!thActions,
          thAlign: thCs ? thCs.textAlign : null,
          thContentJustify: thActions && thActions.querySelector('.th-content') ? window.getComputedStyle(thActions.querySelector('.th-content')).justifyContent : null,
          tdAlign: tdCs ? tdCs.textAlign : null,
          buttonCountInRow: rowButtons.length,
          buttons: rowButtons,
          footerFound: !!footer,
          footerDetails,
          tfootFound: !!tfoot,
          tfootDetails
        };
      }, tab);

      report[tab] = audit;

      // Scroll to bottom & take screenshot of bottom area
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(500);

      const bottomPath = path.join(ARTIFACT_DIR, `audit_bottom_${tab}.png`);
      await page.screenshot({ path: bottomPath });
      console.log(`Saved screenshot: ${bottomPath}`);
    } else {
      console.log(`Tab ${tab} button not found!`);
    }
  }

  console.log('\n================ AUDIT REPORT ================');
  console.log(JSON.stringify(report, null, 2));

  await browser.close();
})();
