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

  console.log('1. Opening http://127.0.0.1:4300 on Google Chrome...');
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

  console.log('3. Navigating to Dispatch tab...');
  await page.waitForTimeout(1000);
  await page.locator('[data-tab="dispatch"]').first().click({ force: true });
  const viewBtn = page.locator('button[title*="Delivery Challan"]:visible, button[title*="Challan"]:visible').first();
  await viewBtn.waitFor({ state: 'visible', timeout: 25000 });
  await page.waitForTimeout(500);

  console.log('4. Opening Delivery Challan & Dispatch Dossier pop card...');
  await viewBtn.click({ timeout: 5000, force: true });
  await page.waitForTimeout(1000);

  const screenPath = path.join(ARTIFACT_DIR, 'chrome_test_dispatch_popcard.png');
  await page.screenshot({ path: screenPath });
  console.log('Saved on-screen popcard:', screenPath);

  const boxInfo = await page.evaluate(() => {
    const ov = document.querySelector('.dispatch-dossier-overlay');
    const dg = document.querySelector('.dispatch-dossier-dialog');
    const ovS = ov ? getComputedStyle(ov) : null;
    const dgS = dg ? getComputedStyle(dg) : null;
    return {
      ovRect: ov ? ov.getBoundingClientRect() : null,
      ovStyle: ovS ? { pos: ovS.position, disp: ovS.display, align: ovS.alignItems, just: ovS.justifyContent, left: ovS.left, top: ovS.top, w: ovS.width, h: ovS.height } : null,
      dgRect: dg ? dg.getBoundingClientRect() : null,
      dgStyle: dgS ? { pos: dgS.position, top: dgS.top, left: dgS.left, transform: dgS.transform, margin: dgS.margin, w: dgS.width, h: dgS.height, maxH: dgS.maxHeight } : null
    };
  });
  console.log('4b. Screen Box Info:', JSON.stringify(boxInfo, null, 2));

  console.log('5. Switching to Chrome Print Media & generating PDF...');
  await page.emulateMedia({ media: 'print' });
  await page.waitForTimeout(500);

  const printPath = path.join(ARTIFACT_DIR, 'chrome_test_dispatch_print.png');
  await page.screenshot({ path: printPath });
  console.log('Saved print preview screenshot:', printPath);

  const pdfPath = path.join(ARTIFACT_DIR, 'chrome_test_dispatch.pdf');
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' }
  });
  console.log('Saved real Chrome PDF:', pdfPath);

  const audit = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('*'));
    let darkCount = 0;
    const darkDetails = [];
    for (const el of els) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
      const bg = style.backgroundColor;
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 25) {
        const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (m) {
          const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3]);
          const a = m[4] !== undefined ? parseFloat(m[4]) : 1.0;
          if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
            darkCount++;
            darkDetails.push({ tag: el.tagName, class: el.className, bg, w: Math.round(rect.width), h: Math.round(rect.height) });
          }
        }
      }
    }
    const hasLetterhead = !!document.querySelector('.print-official-letterhead, .letterhead-header, .dossier-letterhead');
    const hasSeal = !!document.querySelector('.corporate-seal, .official-corporate-seal, .official-stamp-seal');
    return { darkCount, darkDetails, hasLetterhead, hasSeal };
  });

  console.log('6. Chrome Print Audit Result:', JSON.stringify(audit, null, 2));
  await browser.close();
})();
