import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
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

async function run(tabName) {
  const artifactDir = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });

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

  await page.goto(`http://127.0.0.1:4300/${tabName}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const measurements = await page.evaluate(() => {
    const th = document.querySelector('table thead th');
    const thHeight = th ? window.getComputedStyle(th).height : 'N/A';
    const tr = document.querySelector('table thead tr');
    const trHeight = tr ? window.getComputedStyle(tr).height : 'N/A';
    const searchBox = document.querySelector('.toolbar-search-box, .search-input-box, .toolbar-search-wrapper, .inv-search-box, .erp-search-group');
    const searchWidth = searchBox ? window.getComputedStyle(searchBox).width : 'N/A';
    const colBtn = document.querySelector('.columns-dropdown-wrap button, .col-manager-dropdown-wrapper button, .btn-cols, .erp-dropdown > button');
    const colBtnText = colBtn ? colBtn.innerText.trim().replace(/\s+/g, ' ') : 'N/A';
    const ths = Array.from(document.querySelectorAll('table thead th')).map(t => t.innerText.trim().replace(/\s+/g, ' '));

    return {
      url: window.location.href,
      thHeight,
      trHeight,
      searchWidth,
      colBtnText,
      ths
    };
  });

  console.log(`Measurements for ${tabName}:`, measurements);

  const screenshotPath = path.join(artifactDir, `eval_${tabName}.png`);
  await page.screenshot({ path: screenshotPath });
  console.log(`Saved screenshot to: ${screenshotPath}`);

  await browser.close();
}

const tab = process.argv[2] || 'inventory';
run(tab).catch(console.error);

