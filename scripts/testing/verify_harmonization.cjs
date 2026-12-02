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

  console.log('Navigating to http://127.0.0.1:4300...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1500);

  const userField = await page.$('#username');
  if (userField) {
    console.log('Logging in as SUPER_ADMIN...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 30000 });
    await page.waitForTimeout(1500);
  }

  const tabs = ['production', 'vendors', 'sales', 'dispatch', 'raw-materials', 'party', 'payments'];
  const auditResults = {};

  for (const tab of tabs) {
    console.log(`Checking tab: ${tab}...`);
    const tabBtn = page.locator(`[data-tab="${tab}"]`).first();
    if (await tabBtn.count()) {
      await tabBtn.click({ force: true });
      await page.waitForTimeout(1200);

      const metrics = await page.evaluate((tabName) => {
        const thActions = document.querySelector('table thead th.th-actions, table thead th.actions-col, table thead th.col-actions, table thead th:last-child');
        const tdActions = document.querySelector('table tbody td.td-actions, table tbody td.actions-col, table tbody td.col-actions, table tbody td:last-child:has(button)');
        const footer = document.querySelector('.erp-table-footer, .table-pagination, .table-pagination-footer');
        const buttons = Array.from(document.querySelectorAll('table tbody td button:not(.btn-link):not(.btn-text)')).slice(0, 4).map(b => {
          const cs = window.getComputedStyle(b);
          return {
            cls: b.className,
            w: cs.width,
            h: cs.height,
            bg: cs.backgroundColor,
            color: cs.color,
            radius: cs.borderRadius,
            margin: cs.margin
          };
        });

        const footerCs = footer ? window.getComputedStyle(footer) : null;
        const thCs = thActions ? window.getComputedStyle(thActions) : null;
        const tdCs = tdActions ? window.getComputedStyle(tdActions) : null;

        return {
          tab: tabName,
          thAlign: thCs ? thCs.textAlign : null,
          tdAlign: tdCs ? tdCs.textAlign : null,
          footerPresent: !!footer,
          footerHeight: footerCs ? footerCs.height : null,
          footerBorder: footerCs ? footerCs.border : null,
          footerRadius: footerCs ? footerCs.borderRadius : null,
          buttonsCount: buttons.length,
          sampleButtons: buttons
        };
      }, tab);

      auditResults[tab] = metrics;

      // Scroll to bottom and snap full page screenshot
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(400);

      const bottomPath = path.join(ARTIFACT_DIR, `snap_perfect_bottom_${tab}.png`);
      await page.screenshot({ path: bottomPath });
      console.log(`Saved bottom screenshot for ${tab}`);
    }
  }

  console.log('\n--- AUDIT SUMMARY ---');
  console.log(JSON.stringify(auditResults, null, 2));

  await browser.close();
})();
