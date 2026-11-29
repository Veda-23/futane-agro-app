const fs = require('fs');
const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

(async () => {
  console.log('Launching official Google Chrome browser...');
  const browser = await playwright.chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--window-size=1440,900']
  });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('console', msg => console.log('CHROME_CONSOLE:', msg.text()));
  page.on('requestfailed', req => console.log('REQ_FAILED:', req.url(), req.failure()?.errorText));
  page.on('response', resp => {
    if (resp.url().includes('/api/')) console.log('API_RESP:', resp.status(), resp.url());
  });

  console.log('Navigating to http://127.0.0.1:4300 ...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load' });
  await page.waitForTimeout(1500);

  // Authenticate
  const userField = await page.$('#username');
  if (userField) {
    console.log('Logging in as SUPER_ADMIN on Google Chrome...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    console.log('Submitted credentials, checking for OTP screen...');
    
    try {
      const otpChip = await page.waitForSelector('.uat-otp-quickchip', { timeout: 6000 });
      if (otpChip) {
        console.log('OTP screen detected! Clicking .uat-otp-quickchip...');
        await otpChip.click();
        await page.waitForTimeout(400);
        console.log('Clicking #otp-verify-submit-btn...');
        await page.click('#otp-verify-submit-btn');
      }
    } catch (e) {
      console.log('Direct login or OTP chip not needed:', e.message);
    }

    console.log('Waiting for sidebar navigation to mount...');
    await page.waitForSelector('.sidebar [data-tab], app-sidebar [data-tab]', { timeout: 25000 });
    console.log('Sidebar mounted successfully!');
    await page.waitForTimeout(1000);
  }

  // 1. Audit DISPATCH tab (Screenshot 1 & 2 in user reference)
  console.log('\n--- Auditing DISPATCH tab on Google Chrome ---');
  await page.locator('[data-tab="dispatch"]').first().click({ force: true });
  console.log('Clicked dispatch nav, waiting for table rows...');
  await page.waitForSelector('app-dispatch tbody tr', { timeout: 20000 });
  await page.waitForTimeout(1000);

  // Click View Dispatch Dossier / Delivery Challan
  const dispatchViewBtn = page.locator('app-dispatch tbody tr button.btn-view, app-dispatch tbody tr button.btn-row-action, app-dispatch button.btn-action-view').first();
  const dispatchCount = await dispatchViewBtn.count();
  console.log('Dispatch view buttons found:', dispatchCount);

  if (dispatchCount > 0) {
    await dispatchViewBtn.click({ force: true });
    await page.waitForTimeout(1000);

    // Capture on-screen pop card
    const popcardPath = path.join(ARTIFACT_DIR, 'chrome_verified_popcard_dispatch.png');
    await page.screenshot({ path: popcardPath });
    console.log('Saved Chrome on-screen pop card:', popcardPath);

    // Emulate print media
    await page.emulateMedia({ media: 'print' });
    const printPath = path.join(ARTIFACT_DIR, 'chrome_verified_print_dispatch.png');
    await page.screenshot({ path: printPath });
    console.log('Saved Chrome print preview:', printPath);

    // Generate real PDF via Chrome
    const pdfPath = path.join(ARTIFACT_DIR, 'chrome_delivery_challan.pdf');
    await page.pdf({
      path: pdfPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' }
    });
    console.log('Generated real PDF with Chrome:', pdfPath);

    // Audit print DOM for dark backgrounds
    const auditDispatch = await page.evaluate(() => {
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
            // Dark background threshold (< 60,60,60) excluding the official emerald header (#065f46)
            if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
              darkCount++;
              darkDetails.push({ tag: el.tagName, class: el.className, bg, w: Math.round(rect.width), h: Math.round(rect.height) });
            }
          }
        }
      }
      const hasLetterhead = !!document.querySelector('.print-official-letterhead, .letterhead-header, .dispatch-dossier-header');
      const hasSeal = !!document.querySelector('.corporate-seal, .official-corporate-seal');
      return { darkCount, darkDetails, hasLetterhead, hasSeal };
    });

    console.log('Chrome Dispatch Print Audit:', JSON.stringify(auditDispatch, null, 2));

    // Reset to screen media
    await page.emulateMedia({ media: 'screen' });

    // Close modal
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }

  // 2. Audit VENDORS tab (Screenshot 3 in user reference)
  console.log('\n--- Auditing VENDORS tab on Google Chrome ---');
  await page.locator('[data-tab="vendors"]').first().click({ force: true });
  console.log('Clicked vendors nav, waiting for table rows...');
  await page.waitForSelector('app-vendors tbody tr', { timeout: 20000 });
  await page.waitForTimeout(1000);

  const vendorViewBtn = page.locator('app-vendors tbody tr button.btn-view, app-vendors tbody tr button.btn-row-action, app-vendors button.btn-action-view, app-vendors .btn-dossier').first();
  const vendorCount = await vendorViewBtn.count();
  console.log('Vendor view buttons found:', vendorCount);

  if (vendorCount > 0) {
    await vendorViewBtn.click({ force: true });
    await page.waitForTimeout(1000);

    const vendorPopcardPath = path.join(ARTIFACT_DIR, 'chrome_verified_popcard_vendors.png');
    await page.screenshot({ path: vendorPopcardPath });
    console.log('Saved Chrome on-screen pop card:', vendorPopcardPath);

    await page.emulateMedia({ media: 'print' });
    const vendorPrintPath = path.join(ARTIFACT_DIR, 'chrome_verified_print_vendors.png');
    await page.screenshot({ path: vendorPrintPath });
    console.log('Saved Chrome print preview:', vendorPrintPath);

    const vendorPdfPath = path.join(ARTIFACT_DIR, 'chrome_supplier_dossier.pdf');
    await page.pdf({
      path: vendorPdfPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' }
    });
    console.log('Generated real PDF with Chrome:', vendorPdfPath);

    const auditVendor = await page.evaluate(() => {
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
      const hasSeal = !!document.querySelector('.corporate-seal, .official-corporate-seal');
      return { darkCount, darkDetails, hasLetterhead, hasSeal };
    });

    console.log('Chrome Vendor Print Audit:', JSON.stringify(auditVendor, null, 2));
  }

  await browser.close();
  console.log('\n================ GOOGLE CHROME VERIFICATION COMPLETE ================');
})();
