import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
import http from 'http';
import fs from 'fs';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request(`http://127.0.0.1:4300${urlPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataStr)
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { resolve(data); }
      });
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

async function test() {
  console.log('Logging in...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Auth token:', !!auth.token);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate(a => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  await page.goto('http://127.0.0.1:4300/dashboard', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  // Click raw-materials tab
  console.log('Navigating to Raw Materials...');
  await page.evaluate(() => {
    const el = document.querySelector('li[data-tab="raw-materials"]') ||
               document.querySelector('[data-tab="raw-materials"]');
    if (el) el.click();
  });
  await page.waitForTimeout(2000);

  // Find Refresh button and click it
  console.log('Clicking Refresh...');
  const clicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const refBtn = buttons.find(b => b.innerText && b.innerText.includes('Refresh'));
    if (refBtn) {
      refBtn.click();
      return true;
    }
    return false;
  });
  console.log('Refresh clicked:', clicked);
  await page.waitForTimeout(800);

  // Extract toast details
  const details = await page.evaluate(() => {
    const popup = document.querySelector('.swal2-popup, .futane-toast-popup');
    if (!popup) return { error: 'No popup found' };
    const heading = popup.querySelector('.futane-toast-heading, [class*="heading"]');
    const msg = popup.querySelector('.futane-toast-message, [class*="message"]');
    const csH = heading ? window.getComputedStyle(heading) : null;
    const csM = msg ? window.getComputedStyle(msg) : null;
    return {
      outerHTML: popup.outerHTML,
      headingFound: !!heading,
      headingText: heading ? heading.innerText : null,
      headingColor: csH ? csH.color : null,
      headingDisplay: csH ? csH.display : null,
      headingVisibility: csH ? csH.visibility : null,
      headingOpacity: csH ? csH.opacity : null,
      headingHeight: csH ? csH.height : null,
      messageFound: !!msg,
      messageText: msg ? msg.innerText : null,
      messageColor: csM ? csM.color : null
    };
  });

  console.log('Details:', JSON.stringify(details, null, 2));
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/toast_refreshed_screenshot.png' });

  await browser.close();
}

test().catch(err => {
  console.error(err);
  process.exit(1);
});
