const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require(path.resolve(__dirname, '../frontend/node_modules/playwright'));

const ARTIFACTS_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({
      hostname: '127.0.0.1',
      port: 8081,
      path: urlPath,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, res => {
      let respData = '';
      res.on('data', c => respData += c);
      res.on('end', () => {
        try {
          resolve(JSON.parse(respData));
        } catch (e) {
          resolve(respData);
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function verifyToast() {
  console.log('Authenticating via API...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Got token:', !!auth.token);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate(a => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token);
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token);
    document.cookie = 'erp_session_cookie=' + a.token + '; path=/; SameSite=Strict';
  }, auth);

  console.log('Navigating to http://127.0.0.1:4300/dashboard ...');
  await page.goto('http://127.0.0.1:4300/dashboard', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  console.log('Switching to Raw Materials tab...');
  await page.evaluate(() => {
    const el = document.querySelector('li[data-tab="raw-materials"]') ||
               document.querySelector('[data-tab="raw-materials"]');
    if (el) el.click();
  });
  await page.waitForTimeout(2000);

  console.log('Current URL:', page.url());
  const refreshBtn = page.locator('app-raw-materials button:has-text("Refresh"), button[title="Refresh data from server"]').first();
  await refreshBtn.waitFor({ state: 'visible', timeout: 10000 });
  console.log('Clicking Refresh button...');
  await refreshBtn.click();

  console.log('Waiting for toast popup...');
  const toastHeading = page.locator('.futane-toast-heading').first();
  await toastHeading.waitFor({ state: 'visible', timeout: 8000 });

  const headingText = await toastHeading.innerText();
  const headingStyles = await toastHeading.evaluate(el => {
    const computed = window.getComputedStyle(el);
    return {
      color: computed.color,
      fontSize: computed.fontSize,
      fontWeight: computed.fontWeight,
      visibility: computed.visibility,
      display: computed.display,
      opacity: computed.opacity
    };
  });

  console.log('Toast heading text:', headingText);
  console.log('Toast heading computed styles:', JSON.stringify(headingStyles, null, 2));

  const toastPopup = page.locator('.futane-toast-popup').first();
  const toastScreenshotPath = path.join(ARTIFACTS_DIR, 'toast_heading_visible_verified.png');
  await toastPopup.screenshot({ path: toastScreenshotPath });
  console.log('Saved toast popup screenshot to:', toastScreenshotPath);

  const fullScreenshotPath = path.join(ARTIFACTS_DIR, 'toast_heading_full_context.png');
  await page.screenshot({ path: fullScreenshotPath, fullPage: false });
  console.log('Saved full context screenshot to:', fullScreenshotPath);

  await browser.close();
  console.log('SUCCESS: Verification finished cleanly!');
}

verifyToast().catch(err => {
  console.error('Error during verification:', err);
  process.exit(1);
});
