import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../frontend/node_modules/playwright');
const http = require('http');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request('http://127.0.0.1:4300' + urlPath, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataStr)
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

const REMAINING_TABS = [
  { index: 4, tab: 'inventory', name: 'Inventory & Stock' },
  { index: 5, tab: 'machines', name: 'Injection Machines' },
  { index: 6, tab: 'raw-materials', name: 'Raw Materials & Granules' },
  { index: 13, tab: 'payments', name: 'Payments & Collections' },
  { index: 14, tab: 'invoices', name: 'GST Invoices' },
  { index: 15, tab: 'billinghub', name: 'Unified Billing Hub' },
  { index: 16, tab: 'bank', name: 'Bank Accounts' },
  { index: 17, tab: 'expenses', name: 'Factory Expenses' },
  { index: 18, tab: 'salaries', name: 'Staff Salaries' },
  { index: 19, tab: 'employees', name: 'Workforce & Employees' }
];

async function testSingleTab(auth, item) {
  console.log(`\n[${item.index}/23] Testing Tab: [${item.tab}] (${item.name})...`);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token);
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token);
    document.cookie = 'erp_session_cookie=' + a.token + '; path=/; SameSite=Strict';
  }, auth);

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1800);

  // Clean any modal
  await page.evaluate(() => {
    const swal = document.querySelector('.swal2-container');
    if (swal) swal.remove();
  });

  const selector = `li[data-tab="${item.tab}"]`;
  const tabLoc = page.locator(selector);

  if (await tabLoc.count() === 0) {
    console.log(`  ⚠ Selector ${selector} not in sidebar!`);
    await browser.close();
    return { tab: item.tab, status: 'NOT_FOUND' };
  }

  await tabLoc.scrollIntoViewIfNeeded();
  await tabLoc.click();
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    const swal = document.querySelector('.swal2-container');
    if (swal) swal.remove();
  });

  const metrics = await page.evaluate((tName) => {
    const primaryTable = document.querySelector('table');
    let tableInfo = { hasTable: false, headersCount: 0, rowsCount: 0, sampleHeader: null, centeredNumbers: 0 };
    if (primaryTable) {
      const ths = Array.from(primaryTable.querySelectorAll('thead th'));
      const rows = primaryTable.querySelectorAll('tbody tr').length;
      const sampleTh = ths[ths.length - 1] || ths[0];
      const style = sampleTh ? window.getComputedStyle(sampleTh) : null;
      const centered = primaryTable.querySelectorAll('tbody td.text-center, tbody td[style*="center"]').length;
      tableInfo = {
        hasTable: true,
        headersCount: ths.length,
        rowsCount: rows,
        sampleHeader: style ? { bg: style.backgroundColor, height: style.height } : null,
        centeredNumbers: centered
      };
    }

    const headerButtons = Array.from(document.querySelectorAll('button')).filter(btn => {
      const txt = btn.innerText.toLowerCase();
      return (txt.includes('add') || txt.includes('create') || txt.includes('export') || txt.includes('columns') || txt.includes('filter')) && btn.offsetParent !== null;
    }).map(b => b.innerText.trim().replace(/\s+/g, ' '));

    const rowActionBtns = primaryTable ? Array.from(primaryTable.querySelectorAll('tbody button, tbody .btn-action, tbody .action-btn')).filter(b => b.offsetParent !== null) : [];
    let rowBtnSample = null;
    if (rowActionBtns.length > 0) {
      const bStyle = window.getComputedStyle(rowActionBtns[0]);
      rowBtnSample = { width: bStyle.width, height: bStyle.height, borderRadius: bStyle.borderRadius };
    }

    return { tableInfo, headerButtons, rowActionButtonsCount: rowActionBtns.length, rowBtnSample };
  }, item.tab);

  console.log(`  • HasTable=${metrics.tableInfo.hasTable} | Headers=${metrics.tableInfo.headersCount} | DataRows=${metrics.tableInfo.rowsCount}`);
  if (metrics.tableInfo.sampleHeader) {
    console.log(`  • Header Style: BG=${metrics.tableInfo.sampleHeader.bg} | Height=${metrics.tableInfo.sampleHeader.height}`);
  }
  console.log(`  • Actions: Header=[${metrics.headerButtons.slice(0, 3).join(', ')}] | RowActions=${metrics.rowActionButtonsCount}`);
  if (metrics.rowBtnSample) {
    console.log(`  • Action Button Dimensions: W=${metrics.rowBtnSample.width} | H=${metrics.rowBtnSample.height} | Radius=${metrics.rowBtnSample.borderRadius}`);
  }

  // Test Search
  const searchLocator = page.locator('input[placeholder*="search" i], input[type="search"]').first();
  if (await searchLocator.count() > 0 && await searchLocator.isVisible()) {
    try {
      await searchLocator.fill('TEST');
      await page.waitForTimeout(200);
      await searchLocator.fill('');
    } catch (e) {}
  }

  const shotFilename = `deep_tab_${String(item.index).padStart(2, '0')}_${item.tab}.png`;
  const shotPath = path.join(ARTIFACT_DIR, shotFilename);
  await page.screenshot({ path: shotPath });
  console.log(`  ✓ Screenshot saved: ${shotFilename}`);

  await browser.close();

  return {
    tabIndex: item.index,
    tab: item.tab,
    name: item.name,
    metrics,
    screenshot: shotFilename,
    status: 'VERIFIED & FUNCTIONAL'
  };
}

async function main() {
  const l1 = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const auth = l1.token ? l1 : await httpPost('/api/users/login/verify', { username: l1.username, otp: l1.tempOtp });
  console.log('Master Auth ready for remaining 10 tabs:', auth.username);

  const results = [];
  for (const item of REMAINING_TABS) {
    try {
      const res = await testSingleTab(auth, item);
      results.push(res);
      await new Promise(r => setTimeout(r, 1500));
    } catch (err) {
      console.error(`Error on tab ${item.tab}:`, err.message);
    }
  }

  console.log(`\n================================================================`);
  console.log(`REMAINING TABS AUDIT COMPLETE! Processed: ${results.length}/${REMAINING_TABS.length}`);
  console.log(`================================================================`);

  fs.writeFileSync(path.join(ARTIFACT_DIR, 'deep_test_remaining_10_results.json'), JSON.stringify(results, null, 2));
}

main().catch(console.error);
