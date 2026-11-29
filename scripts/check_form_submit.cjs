const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load' });
  await page.waitForTimeout(2000);

  await page.fill('#username', 'SUPER_ADMIN');
  await page.fill('#password', 'superadmin123');

  // Check form validity and inputs
  const formData = await page.evaluate(() => {
    const u = document.querySelector('#username');
    const p = document.querySelector('#password');
    const form = document.querySelector('form');
    const btn = document.querySelector('#login-submit-btn');
    return {
      uVal: u ? u.value : null,
      pVal: p ? p.value : null,
      btnDisabled: btn ? btn.disabled : null,
      btnText: btn ? btn.innerText : null,
      formValid: form ? form.checkValidity() : null
    };
  });
  console.log('Form state before submit:', formData);

  // Press Enter on password field
  console.log('Pressing Enter on password field...');
  await page.locator('#password').press('Enter');

  await page.waitForTimeout(5000);

  const afterState = await page.evaluate(() => {
    const err = document.querySelector('.auth-alert-box, .alert-error, .login-error');
    return {
      errText: err ? err.innerText : null,
      bodySnippet: document.body.innerText.substring(0, 300).replace(/\n/g, ' ')
    };
  });
  console.log('State after submit:', afterState);

  await browser.close();
})();
