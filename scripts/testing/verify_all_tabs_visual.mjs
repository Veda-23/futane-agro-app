import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
import http from 'http';
import fs from 'fs';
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

async function verifyAllTabs() {
  const artifactDir = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';
  
  // 1. Authenticate with backend using correct endpoint
  console.log('Authenticating with backend at /api/users/login...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Login success! User:', auth.username, 'Role:', auth.role, 'Token received:', !!auth.token);

  const tabs = [
    { id: 'inventory', title: 'Finished Goods Inventory' },
    { id: 'employees', title: 'Workforce Roster' },
    { id: 'expenses', title: 'Expense Vouchers' },
    { id: 'bank', title: 'Bank Ledger' },
    { id: 'parties', title: 'Commercial Parties' },
    { id: 'vendors', title: 'Suppliers Directory' },
    { id: 'dispatch', title: 'Dispatch Registry' },
    { id: 'raw-materials', title: 'Raw Materials (Reference Standard)' }
  ];

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  // Seed session
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  const report = [];

  for (const tab of tabs) {
    console.log(`\n==========================================`);
    console.log(`Auditing Tab: ${tab.id} (${tab.title})`);
    console.log(`==========================================`);
    await page.goto(`http://127.0.0.1:4300/${tab.id}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1500);

    // Evaluate layout measurements
    const metrics = await page.evaluate(() => {
      // 1. Header height
      const th = document.querySelector('table thead th, .modern-table thead th, .enterprise-table thead th, .inv-table thead th, .vendor-data-table thead th');
      const thHeight = th ? window.getComputedStyle(th).height : 'N/A';

      // 2. Search box width
      const searchBox = document.querySelector('.toolbar-search-box, .search-input-box, .toolbar-search-wrapper, .erp-search-group, .inv-search-box');
      const searchBoxWidth = searchBox ? window.getComputedStyle(searchBox).width : 'N/A';

      // 3. Search icon color
      const searchIcon = document.querySelector('.search-icon, .inv-search-icon, .erp-search-icon, .toolbar-search-box i');
      const searchIconColor = searchIcon ? window.getComputedStyle(searchIcon).color : 'N/A';

      // 4. Density active bg
      const activeDensity = document.querySelector('.density-btn.active, .btn-density.active');
      const densityBg = activeDensity ? window.getComputedStyle(activeDensity).backgroundColor : 'N/A';

      // 5. Columns button text
      const colBtn = document.querySelector('.columns-dropdown-wrap button, .col-manager-dropdown-wrapper button, .btn-cols, .erp-dropdown > button');
      const colBtnText = colBtn ? colBtn.innerText.trim().replace(/\s+/g, ' ') : 'N/A';

      // 6. Action button dimensions & colors
      const actionBtn = document.querySelector('td .btn-row-action, td .btn-action-icon, td .btn-icon-action, td .btn-inspect, td .btn-view, td .btn-edit, td .btn-delete');
      let actionBtnInfo = 'N/A';
      if (actionBtn) {
        const cs = window.getComputedStyle(actionBtn);
        actionBtnInfo = `${cs.width} x ${cs.height}, radius: ${cs.borderRadius}, bg: ${cs.backgroundColor}`;
      }

      // 7. Check if any header has '...'
      const thTexts = Array.from(document.querySelectorAll('table thead th')).map(el => el.innerText.trim().replace(/\s+/g, ' '));
      const hasHeaderEllipsis = thTexts.some(t => t.includes('...'));

      return {
        thHeight,
        searchBoxWidth,
        searchIconColor,
        densityBg,
        colBtnText,
        actionBtnInfo,
        hasHeaderEllipsis,
        thCount: thTexts.length,
        thTexts
      };
    });

    console.log(`Results for ${tab.id}:`, metrics);
    report.push({ tab: tab.id, ...metrics });

    // Save screenshot
    const screenshotPath = path.join(artifactDir, `verified_final_${tab.id}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Saved screenshot: verified_final_${tab.id}.png`);
  }

  await browser.close();
  console.log('\n==========================================');
  console.log('AUDIT SUMMARY REPORT:');
  console.log('==========================================');
  console.log(JSON.stringify(report, null, 2));
}

verifyAllTabs().catch(console.error);
