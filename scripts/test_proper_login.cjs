const fs = require('fs');
const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);

  const userField = page.locator('#username');
  if (await userField.count() > 0) {
    console.log('Step 1: Entering credentials...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForTimeout(1500);

    // Step 2: Handle OTP
    const otpChip = page.locator('.uat-otp-quickchip');
    if (await otpChip.count() > 0) {
      console.log('Step 2: Auto-filling Demo OTP...');
      await otpChip.click();
      await page.waitForTimeout(500);
      await page.click('#otp-verify-submit-btn');
      console.log('Submitted OTP verify!');
      await page.waitForTimeout(2000);
    }
  }

  await page.waitForSelector('app-sidebar', { timeout: 10000 });
  console.log('SUCCESS: Logged in and app-sidebar is visible!');

  // Check dispatch tab
  const dispatchNav = page.locator('.sidebar .nav-label').filter({ hasText: /^Dispatch$/i }).first();
  await dispatchNav.click({ force: true });
  await page.waitForTimeout(1500);

  // Open dispatch dossier
  const viewBtn = page.locator('app-dispatch button.btn-row-action.btn-view, app-dispatch button[title*="Delivery Challan"]').first();
  await viewBtn.click({ force: true });
  await page.waitForTimeout(1000);

  // Emulate print and screenshot
  await page.emulateMedia({ media: 'print' });
  const printScreenshotPath = path.join('C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d', 'verified_dispatch_print.png');
  await page.screenshot({ path: printScreenshotPath });
  console.log('Saved verified_dispatch_print.png');

  // Verify zero dark elements
  const darks = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('*'));
    let darkList = [];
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
            darkList.push({ tag: el.tagName, class: el.className, bg, w: Math.round(rect.width), h: Math.round(rect.height) });
          }
        }
      }
    }
    return darkList;
  });

  console.log('Dispatch print dark elements count:', darks.length);
  await browser.close();
})();
