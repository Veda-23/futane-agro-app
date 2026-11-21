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
    }, res => {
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

async function captureTab(tabId, auth) {
  const artifactDir = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate((a) => {
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(1000);

  await page.evaluate((t) => {
    const el = document.querySelector(`li[data-tab="${t}"]`) || document.querySelector(`[data-tab="${t}"]`);
    if (el) el.click();
  }, tabId);

  await page.waitForTimeout(2200);

  // Measure DOM metrics
  const auditData = await page.evaluate((t) => {
    const table = document.querySelector('table');
    const thead = table ? table.querySelector('thead') : null;
    const tr = thead ? thead.querySelector('tr') : null;
    const ths = tr ? Array.from(tr.querySelectorAll('th')) : [];

    const searchBox = document.querySelector('.toolbar-search-box, .search-input-box, .search-wrapper, .erp-search-group');
    const filterBtn = document.querySelector('.filter-trigger-btn, .btn-filter, .btn-filter-trigger');
    const densityActive = document.querySelector('.density-group .active');
    const colBtn = document.querySelector('.col-manager-dropdown-wrapper button, .columns-dropdown-wrap button, .btn-cols, .erp-dropdown > button');

    return {
      tabId: t,
      tableFound: !!table,
      headerRowHeight: tr ? Math.round(tr.getBoundingClientRect().height) : null,
      thCount: ths.length,
      allThHeights: ths.map(th => Math.round(th.getBoundingClientRect().height)),
      searchBoxWidth: searchBox ? Math.round(searchBox.getBoundingClientRect().width) : null,
      filterBtnFound: !!filterBtn,
      densityActiveBg: densityActive ? window.getComputedStyle(densityActive).backgroundColor : null,
      colBtnLabel: colBtn ? colBtn.innerText.trim().replace(/\n/g, ' ') : null
    };
  }, tabId);

  const savePath = path.join(artifactDir, `verified_${tabId}.png`);
  await page.screenshot({ path: savePath, fullPage: false });
  console.log(`[SAVED] ${tabId} -> ${savePath} | Header: ${auditData.headerRowHeight}px | ColBtn: "${auditData.colBtnLabel}" | FilterBtn: ${auditData.filterBtnFound}`);

  await browser.close();
  return auditData;
}

async function run() {
  console.log('Authenticating as SUPER_ADMIN...');
  let auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  if (!auth.token && auth.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: auth.username, otp: auth.tempOtp });
  }

  const extraTabs = [
    'sales', 'drivers', 'transports', 'machines', 'production', 'invoices', 'payments', 'salaries'
  ];

  const results = [];
  for (const t of extraTabs) {
    try {
      const res = await captureTab(t, auth);
      results.push(res);
    } catch (e) {
      console.error(`Error on ${t}:`, e.message);
    }
  }

  console.log('\n--- EXTENDED TABS AUDIT RESULTS ---');
  console.log(JSON.stringify(results, null, 2));
}

run().catch(console.error);

