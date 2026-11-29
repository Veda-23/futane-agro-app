const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  page.on('console', msg => {
    const txt = msg.text();
    if (!txt.includes('ENTERPRISE SECURITY') && !txt.includes('Permissions policy')) {
      console.log('LOG:', txt);
    }
  });

  console.log('Navigating to http://127.0.0.1:4300...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load' });
  await page.waitForTimeout(2000);

  // 1. Check if on login page
  const usernameInput = page.locator('#username');
  if (await usernameInput.count() > 0) {
    console.log('On login page. Clicking .uat-credential-pill...');
    await page.evaluate(() => {
      const uat = document.querySelector('.uat-credential-pill');
      if (uat) uat.click();
    });
    await page.waitForTimeout(1500);

    // 2. Check for OTP step
    const otpChip = page.locator('.uat-otp-quickchip');
    if (await otpChip.count() > 0) {
      console.log('OTP screen active. Clicking .uat-otp-quickchip...');
      await page.evaluate(() => {
        const chip = document.querySelector('.uat-otp-quickchip');
        if (chip) chip.click();
      });
      await page.waitForTimeout(500);
      console.log('Submitting OTP verification...');
      await page.evaluate(() => {
        const verifyBtn = document.querySelector('#otp-verify-submit-btn');
        if (verifyBtn) verifyBtn.click();
      });
    }

    console.log('Waiting for dashboard sidebar...');
    await page.waitForSelector('.sidebar', { timeout: 20000 });
    console.log('SUCCESS: Dashboard sidebar detected!');
  } else {
    console.log('Already logged in!');
  }

  const tabs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.sidebar li[data-tab]')).map(el => el.getAttribute('data-tab'));
  });
  console.log('Available navigation tabs:', tabs);

  await browser.close();
})();
