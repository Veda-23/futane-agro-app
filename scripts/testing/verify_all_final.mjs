import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
import http from 'http';
import path from 'path';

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
        try { resolve(JSON.parse(respData)); } catch (e) { resolve(respData); }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function verifyAllFinal() {
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });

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

  await page.goto('http://127.0.0.1:4300/dashboard', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    const el = document.querySelector('li[data-tab="transports"]');
    if (el) el.click();
  });
  await page.waitForTimeout(2000);

  const report = await page.evaluate(() => {
    const iconBox = document.querySelector('app-transports .header-icon-box');
    const primaryBtn = document.querySelector('app-transports .btn-header-primary, app-transports button.btn-primary.btn-header-primary');
    const ths = Array.from(document.querySelectorAll('app-transports .enterprise-transports-table thead th'));

    return {
      iconBoxBg: iconBox ? window.getComputedStyle(iconBox).backgroundImage : 'none',
      primaryBtnText: primaryBtn ? primaryBtn.innerText.trim() : 'none',
      primaryBtnBg: primaryBtn ? window.getComputedStyle(primaryBtn).backgroundImage : 'none',
      headers: ths.map(th => ({
        text: th.innerText.trim(),
        bg: window.getComputedStyle(th).backgroundImage || window.getComputedStyle(th).backgroundColor,
        color: window.getComputedStyle(th).color,
        width: window.getComputedStyle(th).width
      }))
    };
  });

  console.log('FINAL REPORT:', JSON.stringify(report, null, 2));

  // Save full screenshot
  const screenshotPath = path.join(ARTIFACTS_DIR, 'verified_transports_unified_parity_final.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('Saved final screenshot to:', screenshotPath);

  await browser.close();
}

verifyAllFinal().catch(console.error);
