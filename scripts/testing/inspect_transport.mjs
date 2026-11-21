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
        try { resolve(JSON.parse(data)); } catch (e) { resolve(data); }
      });
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

async function inspectTransport() {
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

  // Click Transport tab
  await page.evaluate(() => {
    const el = document.querySelector('li[data-tab="transports"]') ||
               document.querySelector('[data-tab="transports"]');
    if (el) el.click();
  });
  await page.waitForTimeout(2000);

  // Inspect headers
  const headerDetails = await page.evaluate(() => {
    const table = document.querySelector('.enterprise-transports-table, table');
    if (!table) return { error: 'No table found' };
    const ths = Array.from(table.querySelectorAll('thead th'));
    return ths.map(th => {
      const cs = window.getComputedStyle(th);
      return {
        text: th.innerText.trim(),
        className: th.className,
        bg: cs.backgroundColor,
        bgImg: cs.backgroundImage,
        color: cs.color,
        width: cs.width
      };
    });
  });

  console.log('Transports Table Headers:', JSON.stringify(headerDetails, null, 2));

  // Screenshot
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/transport_table_live.png' });
  await browser.close();
}

inspectTransport().catch(console.error);
