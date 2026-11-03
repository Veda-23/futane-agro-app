import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
import http from 'http';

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
        try { resolve(JSON.parse(data)); } catch (e) { resolve({ raw: data }); }
      });
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

(async () => {
  let auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  if (!auth.token && auth.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: auth.username, otp: auth.tempOtp });
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });

  await page.goto('http://127.0.0.1:4300');
  await page.evaluate((a) => {
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);
  await page.goto('http://127.0.0.1:4300');
  await page.waitForTimeout(1000);

  // Navigate to analytics
  await page.evaluate(() => {
    const tab = document.querySelector('li[data-tab="analytics"]');
    if (tab) tab.click();
  });
  await page.waitForTimeout(1500);

  // Capture Telemetry Cockpit view
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/44d60365-f276-4857-be61-439f25b45663/analytics_cockpit_full_verified.png' });

  // Click Executive Power BI tab
  await page.evaluate(() => {
    const embedBtn = document.querySelector('#btn-view-embed');
    if (embedBtn) embedBtn.click();
  });
  await page.waitForTimeout(1500);

  // Capture Executive Power BI Suite view
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/44d60365-f276-4857-be61-439f25b45663/powerbi_boardroom_verified.png' });

  // Navigate to Parties to capture table row selection
  await page.evaluate(() => {
    const tab = document.querySelector('li[data-tab="parties"]');
    if (tab) tab.click();
  });
  await page.waitForTimeout(1000);

  // Select first row and header
  await page.evaluate(() => {
    const header = document.querySelector('th.th-checkbox input');
    if (header) {
      header.checked = true;
      header.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await page.waitForTimeout(500);

  // Capture Parties table with master select all
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/44d60365-f276-4857-be61-439f25b45663/parties_checkbox_master_verified.png' });

  console.log('ALL VERIFICATION SCREENSHOTS CAPTURED SUCCESSFULLY!');
  await browser.close();
})();
