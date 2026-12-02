const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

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
    await page.waitForSelector('.sidebar [data-tab]', { timeout: 30000 });
    await page.waitForTimeout(1200);
  }

  const goTab = async (tabId) => {
    await page.locator(`.sidebar [data-tab="${tabId}"]`).first().click({ force: true });
    const tag = tabId === 'parties' ? 'app-party' : `app-${tabId}`;
    await page.waitForSelector(`${tag} button`, { timeout: 25000 });
    await page.waitForTimeout(800);
  };

  // 1. Raw Materials - verify no horizontal overflow
  await goTab('raw-materials');
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('app-raw-materials button')).find(x => /Log Procurement Batch/i.test(x.textContent || ''));
    if (b) b.click();
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'chrome_fix_raw_materials.png') });
  const rmCheck = await page.evaluate(() => {
    const d = document.querySelector('.erp-drawer.open');
    const body = d?.querySelector('.erp-drawer-body');
    return {
      width: d ? Math.round(d.getBoundingClientRect().width) : 0,
      bodyScrollW: body ? body.scrollWidth : 0,
      bodyClientW: body ? body.clientWidth : 0,
      overflows: body ? body.scrollWidth > body.clientWidth + 2 : false
    };
  });
  console.log('RAW_MATERIALS:', JSON.stringify(rmCheck));
  await page.evaluate(() => document.querySelector('.erp-drawer .drawer-close-btn')?.click());
  await page.waitForTimeout(300);

  // 2. Production -> Monthly Summary modal
  await goTab('production');
  await page.evaluate(() => {
    const tabBtn = Array.from(document.querySelectorAll('app-production button')).find(x => /Monthly Summary/i.test(x.textContent || ''));
    if (tabBtn) tabBtn.click();
  });
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    if (!document.querySelector('.production-modal-backdrop .production-modal-dialog')) {
      const addBtn = Array.from(document.querySelectorAll('app-production button')).find(x => /Add Summary/i.test(x.textContent || ''));
      if (addBtn) addBtn.click();
    }
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'chrome_fix_monthly_summary.png') });
  const ppmCheck = await page.evaluate(() => {
    const dg = document.querySelector('.production-modal-backdrop .production-modal-dialog');
    if (!dg) return { found: false };
    const r = dg.getBoundingClientRect();
    return {
      found: true,
      offsetX: Math.round(r.left + r.width / 2 - 720),
      offsetY: Math.round(r.top + r.height / 2 - 450),
      blur: getComputedStyle(dg.parentElement).backdropFilter
    };
  });
  console.log('MONTHLY_SUMMARY:', JSON.stringify(ppmCheck));
  await page.evaluate(() => document.querySelector('.production-modal-dialog .btn-close-modal')?.click());
  await page.waitForTimeout(300);

  // 3. Sales -> Collect Payment SweetAlert modal
  await goTab('sales');
  await page.evaluate(() => {
    const payBtn = document.querySelector('app-sales button[title*="Collect payment"], app-sales button[aria-label="Collect Payment"]');
    if (payBtn) payBtn.click();
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'chrome_fix_collect_payment.png') });
  const swalCheck = await page.evaluate(() => {
    const pop = document.querySelector('.swal2-popup');
    const inp = document.querySelector('.swal2-input');
    if (!pop) return { found: false };
    const pr = pop.getBoundingClientRect();
    const ir = inp ? inp.getBoundingClientRect() : null;
    return {
      found: true,
      text: document.querySelector('#swal2-html-container')?.textContent?.trim(),
      popupW: Math.round(pr.width),
      inputFits: ir ? ir.right <= pr.right - 10 : true
    };
  });
  console.log('COLLECT_PAYMENT:', JSON.stringify(swalCheck));
  await page.evaluate(() => document.querySelector('.swal2-close, .swal2-cancel')?.click());
  await page.waitForTimeout(300);

  // 4. Dispatch modal
  await goTab('dispatch');
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('app-dispatch button')).find(x => /Create Manifest/i.test(x.textContent || ''));
    if (b) b.click();
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'chrome_fix_dispatch.png') });
  const dispBtns = await page.evaluate(() => Array.from(document.querySelectorAll('.dispatch-modal-dialog .erp-form-actions button')).map(b => b.textContent.trim()));
  console.log('DISPATCH_FOOTER_BTNS:', JSON.stringify(dispBtns));
  await page.evaluate(() => document.querySelector('.dispatch-modal-dialog .btn-close-modal')?.click());
  await page.waitForTimeout(300);

  // 5. Parties header button + modal
  await goTab('parties');
  const partyBtnText = await page.evaluate(() => document.querySelector('app-party header button.btn-primary')?.textContent?.trim());
  await page.evaluate(() => document.querySelector('app-party header button.btn-primary')?.click());
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'chrome_fix_parties.png') });
  console.log('PARTY_BTN_TEXT:', JSON.stringify(partyBtnText));
  await page.evaluate(() => document.querySelector('.party-modal-dialog .btn-close-modal')?.click());

  // 6. Check header button texts on expenses, employees, bank
  for (const t of ['expenses', 'employees', 'bank']) {
    await goTab(t);
    const txt = await page.evaluate((id) => {
      const tag = `app-${id}`;
      return document.querySelector(`${tag} header button.btn-primary`)?.textContent?.trim();
    }, t);
    console.log(`${t.toUpperCase()}_BTN_TEXT:`, JSON.stringify(txt));
  }

  await browser.close();
})();
