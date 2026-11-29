const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300');
  await page.waitForTimeout(2000);
  await page.fill('#username', 'SUPER_ADMIN');
  await page.fill('#password', 'superadmin123');
  await page.click('#login-submit-btn');
  console.log('Clicked login, polling every 2s...');
  for (let i = 1; i <= 10; i++) {
    await page.waitForTimeout(2000);
    const state = await page.evaluate(() => {
      const btn = document.querySelector('#login-submit-btn, #otp-verify-submit-btn');
      const text = btn ? btn.innerText.trim() : 'NO_BTN';
      const hasSidebar = !!document.querySelector('.sidebar');
      const err = document.querySelector('.auth-alert-box, .alert-error');
      const otp = document.querySelector('.uat-otp-quickchip');
      return {
        btnText: text,
        hasSidebar,
        errText: err ? err.innerText.trim() : null,
        hasOtpChip: !!otp
      };
    });
    console.log(`T+${i*2}s:`, JSON.stringify(state));
    if (state.hasOtpChip) {
      console.log('Clicking OTP chip...');
      await page.click('.uat-otp-quickchip');
      await page.waitForTimeout(500);
      await page.click('#otp-verify-submit-btn');
      console.log('Clicked verify OTP!');
    }
    if (state.hasSidebar) {
      console.log('LOGGED IN! Sidebar detected at T+' + (i*2) + 's');
      break;
    }
  }
  await browser.close();
})();
