import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../frontend/node_modules/playwright');
import http from 'http';
import path from 'path';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request(`http://127.0.0.1:4300${urlPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataStr)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ raw: data });
        }
      });
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

async function verify() {
  console.log('Logging in...');
  const l1 = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  let auth = l1;
  if (l1.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: l1.username, otp: l1.tempOtp });
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const artifactDir = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

  const tabs = [
    { id: 'dispatch', name: 'Dispatch' },
    { id: 'inventory', name: 'Inventory' },
    { id: 'sales', name: 'Sales' },
    { id: 'vendors', name: 'Vendors' }
  ];

  for (const tab of tabs) {
    console.log(`Checking ${tab.name}...`);
    const navItem = page.locator(`li[data-tab="${tab.id}"]`);
    if (await navItem.count() > 0) {
      await navItem.click();
      await page.waitForTimeout(1500);
    }

    const headerStyles = await page.evaluate(() => {
      const th = document.querySelector('table thead th:nth-child(2)') || document.querySelector('table thead th');
      if (!th) return null;
      const cs = window.getComputedStyle(th);
      return {
        bg: cs.backgroundImage || cs.backgroundColor,
        color: cs.color,
        borderBottom: cs.borderBottom,
        fontWeight: cs.fontWeight,
        fontSize: cs.fontSize
      };
    });

    console.log(`${tab.name} header styles:`, headerStyles);
    await page.screenshot({ path: path.join(artifactDir, `verified_premium_header_${tab.id}.png`), fullPage: false });
  }

  await browser.close();
  console.log('Verification completed successfully.');
}

verify().catch(console.error);
