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

async function verifyTransportTab() {
  console.log('Authenticating...');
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

  console.log('Navigating to dashboard...');
  await page.goto('http://127.0.0.1:4300/dashboard', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  console.log('Switching to Transport tab...');
  await page.evaluate(() => {
    const el = document.querySelector('li[data-tab="transports"]');
    if (el) el.click();
  });
  await page.waitForTimeout(2000);

  // Measure Header Icon Box in app-transports
  const headerIconData = await page.evaluate(() => {
    const iconBox = document.querySelector('app-transports .header-icon-box');
    if (!iconBox) return { error: 'No icon box in app-transports' };
    const cs = window.getComputedStyle(iconBox);
    return {
      bg: cs.backgroundImage || cs.backgroundColor,
      color: cs.color,
      borderRadius: cs.borderRadius,
      boxShadow: cs.boxShadow
    };
  });
  console.log('Transports Header Icon Box Style:', headerIconData);

  // Measure Register Trip Button in app-transports
  const primaryBtnData = await page.evaluate(() => {
    const btn = document.querySelector('app-transports .btn-header-primary, app-transports button.btn-primary.btn-header-primary');
    if (!btn) return { error: 'No primary button in app-transports' };
    const cs = window.getComputedStyle(btn);
    return {
      text: btn.innerText.trim(),
      bg: cs.backgroundImage || cs.backgroundColor,
      color: cs.color,
      boxShadow: cs.boxShadow
    };
  });
  console.log('Transports Primary Action Button Style:', primaryBtnData);

  // Measure Table Headers in app-transports
  const thDetails = await page.evaluate(() => {
    const ths = Array.from(document.querySelectorAll('app-transports .enterprise-transports-table thead th'));
    return ths.map(th => {
      const cs = window.getComputedStyle(th);
      return {
        text: th.innerText.trim(),
        className: th.className,
        bg: cs.backgroundImage || cs.backgroundColor,
        color: cs.color,
        width: cs.width
      };
    });
  });
  console.log('Transports Table Headers (' + thDetails.length + '):', JSON.stringify(thDetails, null, 2));

  // Take Full Screenshot of Transport tab
  const screenshotPath = path.join(ARTIFACTS_DIR, 'verified_transports_unified_parity.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('Screenshot saved to:', screenshotPath);

  await browser.close();
  console.log('DONE!');
}

verifyTransportTab().catch(console.error);
