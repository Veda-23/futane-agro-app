const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const b = await playwright.chromium.launch({ channel: 'msedge', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('http://127.0.0.1:4300', { waitUntil: 'commit' });
  await p.waitForTimeout(2000);
  console.log('Clicking 1-Click UAT sign in pill...');
  const uatPill = p.locator('.uat-credential-pill').first();
  if (await uatPill.count() > 0) {
    await uatPill.click();
  } else {
    await p.fill('#username', 'SUPER_ADMIN');
    await p.dispatchEvent('#username', 'input');
    await p.fill('#password', 'superadmin123');
    await p.dispatchEvent('#password', 'input');
    await p.click('#login-submit-btn');
  }
  console.log('Clicked login...');
  for (let i = 0; i < 8; i++) {
    await p.waitForTimeout(2000);
    const state = await p.evaluate(() => {
      const sb = document.querySelector('.sidebar');
      const otp = document.querySelector('.otp-container, input[name*="otp"], .mfa-container');
      const err = document.querySelector('.error-banner, .toast-error, .alert-danger');
      return {
        hasSidebar: !!sb,
        hasOtp: !!otp,
        error: err ? err.innerText : null,
        url: window.location.href,
        bodyTextSnippet: document.body.innerText.substring(0, 200).replace(/\n/g, ' ')
      };
    });
    console.log('T+' + ((i+1)*2) + 's:', JSON.stringify(state));
    if (state.hasSidebar) break;
  }
  await b.close();
})();
