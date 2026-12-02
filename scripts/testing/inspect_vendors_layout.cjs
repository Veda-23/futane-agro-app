const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1000);
  const userField = await page.$('#username');
  if (userField) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 30000 });
    await page.waitForTimeout(1000);
  }
  const tabBtn = page.locator('[data-tab="vendors"]').first();
  await tabBtn.click({ force: true });
  await page.waitForTimeout(1500);

  const info = await page.evaluate(() => {
    const v = document.querySelector('app-vendors');
    const tc = v.querySelector('.table-container');
    const trw = v.querySelector('.table-responsive-wrapper');
    const tbl = v.querySelector('table');
    const ftr = v.querySelector('.erp-table-footer');
    const ftrInfo = v.querySelector('.erp-footer-info');
    const ftrCtrl = v.querySelector('.erp-footer-controls');

    function getStyle(el) {
      if (!el) return null;
      const cs = window.getComputedStyle(el);
      return {
        tag: el.tagName,
        className: el.className,
        display: cs.display,
        flexDir: cs.flexDirection,
        width: cs.width,
        maxWidth: cs.maxWidth,
        height: cs.height,
        boxSizing: cs.boxSizing,
        position: cs.position,
        left: cs.left,
        right: cs.right,
        float: cs.float,
        clear: cs.clear,
        gridTemplateColumns: cs.gridTemplateColumns,
        overflow: cs.overflow,
        overflowX: cs.overflowX
      };
    }

    return {
      vendorsContainer: getStyle(v.firstElementChild),
      tableContainer: getStyle(tc),
      tableResponsiveWrapper: getStyle(trw),
      table: getStyle(tbl),
      footer: getStyle(ftr),
      footerInfo: getStyle(ftrInfo),
      footerControls: getStyle(ftrCtrl)
    };
  });

  console.log(JSON.stringify(info, null, 2));
  await browser.close();
})();
