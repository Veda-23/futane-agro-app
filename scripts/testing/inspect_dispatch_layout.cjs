const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300');
  await page.waitForTimeout(1000);
  const userField = await page.$('#username');
  if (userField) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForSelector('.sidebar [data-tab]');
    await page.waitForTimeout(1000);
  }
  await page.click('[data-tab="dispatch"]');
  await page.waitForSelector('app-dispatch table', { timeout: 10000 });
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => {
    const disp = document.querySelector('app-dispatch');
    const tablePanel = disp.querySelector('.erp-table-panel');
    const contentWrap = disp.querySelector('.table-content-wrap');
    const tableContainer = disp.querySelector('.table-container');
    const table = disp.querySelector('table');
    const footer = disp.querySelector('.erp-table-footer');
    return {
      tablePanel: {
        tag: tablePanel ? tablePanel.tagName : null,
        className: tablePanel ? tablePanel.className : null,
        display: tablePanel ? window.getComputedStyle(tablePanel).display : null,
        width: tablePanel ? window.getComputedStyle(tablePanel).width : null
      },
      contentWrap: {
        className: contentWrap ? contentWrap.className : null,
        display: contentWrap ? window.getComputedStyle(contentWrap).display : null,
        flexDir: contentWrap ? window.getComputedStyle(contentWrap).flexDirection : null,
        width: contentWrap ? window.getComputedStyle(contentWrap).width : null
      },
      tableContainer: {
        className: tableContainer ? tableContainer.className : null,
        display: tableContainer ? window.getComputedStyle(tableContainer).display : null,
        width: tableContainer ? window.getComputedStyle(tableContainer).width : null
      },
      table: {
        display: table ? window.getComputedStyle(table).display : null,
        width: table ? window.getComputedStyle(table).width : null
      },
      footer: {
        className: footer ? footer.className : null,
        display: footer ? window.getComputedStyle(footer).display : null,
        width: footer ? window.getComputedStyle(footer).width : null,
        parent: footer && footer.parentElement ? footer.parentElement.className : null
      }
    };
  });
  console.log(JSON.stringify(info, null, 2));
  await browser.close();
})();
