const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1500);

  const userField = await page.$('#username');
  if (userField) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 30000 });
    await page.waitForTimeout(1500);
  }

  const tabBtn = page.locator('[data-tab="vendors"]').first();
  await tabBtn.click({ force: true });
  await page.waitForTimeout(1000);

  const details = await page.evaluate(() => {
    const footer = document.querySelector('.erp-table-footer');
    const tableContainer = document.querySelector('.table-container');
    const wrapper = document.querySelector('.table-responsive-wrapper');
    const thActions = document.querySelector('th.th-actions');
    const tdActions = document.querySelector('td.td-actions');
    const actionGroup = document.querySelector('td.td-actions .action-btn-group');
    const btns = Array.from(document.querySelectorAll('td.td-actions button')).slice(0, 4).map(b => ({
      class: b.className,
      w: window.getComputedStyle(b).width,
      h: window.getComputedStyle(b).height,
      bg: window.getComputedStyle(b).backgroundColor,
      color: window.getComputedStyle(b).color,
      margin: window.getComputedStyle(b).margin,
      borderRadius: window.getComputedStyle(b).borderRadius
    }));
    return {
      tableContainerBorder: tableContainer ? window.getComputedStyle(tableContainer).border : null,
      tableContainerBg: tableContainer ? window.getComputedStyle(tableContainer).backgroundColor : null,
      tableContainerShadow: tableContainer ? window.getComputedStyle(tableContainer).boxShadow : null,
      footerParent: footer?.parentElement?.className,
      footerBorder: footer ? window.getComputedStyle(footer).border : null,
      footerMargin: footer ? window.getComputedStyle(footer).margin : null,
      footerBoxShadow: footer ? window.getComputedStyle(footer).boxShadow : null,
      thActionsAlign: thActions ? window.getComputedStyle(thActions).textAlign : null,
      tdActionsAlign: tdActions ? window.getComputedStyle(tdActions).textAlign : null,
      actionGroupDisplay: actionGroup ? window.getComputedStyle(actionGroup).display : null,
      actionGroupJustify: actionGroup ? window.getComputedStyle(actionGroup).justifyContent : null,
      btns
    };
  });

  console.log(JSON.stringify(details, null, 2));
  await browser.close();
})();
