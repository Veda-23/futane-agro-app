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

async function auditTab(tabId, auth) {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate(({ a, t }) => {
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('activeTab', t);
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, { a: auth, t: tabId });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(1000);

  await page.evaluate((t) => {
    const el = document.querySelector(`li[data-tab="${t}"]`) || document.querySelector(`[data-tab="${t}"]`);
    if (el) el.click();
  }, tabId);

  await page.waitForTimeout(2000);

  const metrics = await page.evaluate((currTab) => {
    // Find active tab container
    const activeContainer = document.querySelector(`.tab-active-view:not([hidden])`) ||
                            document.querySelector(`app-${currTab}`) ||
                            document.body;

    // 1. Search input
    const searchInput = activeContainer.querySelector('input[placeholder*="Search" i], input[placeholder*="search" i], .search-input, .unified-search-input');
    const searchWrapper = searchInput ? (searchInput.closest('.search-box') || searchInput.closest('.search-box-unified') || searchInput.parentElement) : null;
    const searchBoxRect = searchWrapper ? searchWrapper.getBoundingClientRect() : (searchInput ? searchInput.getBoundingClientRect() : null);

    // 2. Filters button
    const filterBtn = Array.from(activeContainer.querySelectorAll('button')).find(b => b.innerText.trim().toLowerCase().includes('filter'));
    const filterRect = filterBtn ? filterBtn.getBoundingClientRect() : null;

    // 3. Density toggle
    const densityGroup = activeContainer.querySelector('.density-toggle-group, .density-toggle, .view-mode-toggle');
    const densityRect = densityGroup ? densityGroup.getBoundingClientRect() : null;
    const activeDensityBtn = densityGroup ? densityGroup.querySelector('.active') : null;
    const activeDensityBg = activeDensityBtn ? window.getComputedStyle(activeDensityBtn).backgroundColor : null;

    // 4. Columns button
    const colsBtn = Array.from(activeContainer.querySelectorAll('button')).find(b => b.innerText.trim().toLowerCase().includes('column') || b.innerText.trim().toLowerCase().includes('cols'));
    const colsText = colsBtn ? colsBtn.innerText.trim() : null;
    const colsRect = colsBtn ? colsBtn.getBoundingClientRect() : null;

    // 5. Table header
    const ths = Array.from(activeContainer.querySelectorAll('table thead th:not([hidden])')).filter(th => {
      const style = window.getComputedStyle(th);
      return style.display !== 'none' && style.visibility !== 'hidden';
    });
    const thHeights = ths.map(th => th.offsetHeight);
    const thTexts = ths.map(th => th.innerText.trim().replace(/\s+/g, ' '));

    // 6. Action buttons
    const actionBtns = Array.from(activeContainer.querySelectorAll('table tbody tr:first-child td.actions-cell button, table tbody tr:first-child .action-btn, table tbody tr:first-child td:last-child button'));
    const actionMetrics = actionBtns.map(b => {
      const style = window.getComputedStyle(b);
      return {
        width: b.offsetWidth,
        height: b.offsetHeight,
        borderRadius: style.borderRadius,
        bgColor: style.backgroundColor
      };
    });

    // 7. Spacing / Borders between toolbar and table
    const toolbar = activeContainer.querySelector('.table-toolbar-container, .table-unified-toolbar, .party-table-toolbar, .toolbar-section, .erp-control-bar, .inv-toolbar');
    const table = activeContainer.querySelector('table');
    let gap = null;
    if (toolbar && table) {
      gap = table.getBoundingClientRect().top - toolbar.getBoundingClientRect().bottom;
    }

    return {
      searchBox: {
        width: searchBoxRect ? Math.round(searchBoxRect.width) : null,
        left: searchBoxRect ? Math.round(searchBoxRect.left) : null
      },
      filterBtn: {
        text: filterBtn ? filterBtn.innerText.trim() : null,
        left: filterRect ? Math.round(filterRect.left) : null,
        adjacentToSearch: (searchBoxRect && filterRect) ? Math.round(filterRect.left - searchBoxRect.right) : null
      },
      density: {
        present: !!densityGroup,
        left: densityRect ? Math.round(densityRect.left) : null,
        activeBg: activeDensityBg
      },
      columnsBtn: {
        text: colsText,
        left: colsRect ? Math.round(colsRect.left) : null
      },
      tableHeader: {
        count: ths.length,
        heights: thHeights.slice(0, 5),
        sampleLabels: thTexts.slice(0, 6)
      },
      gapBetweenToolbarAndTable: gap ? Math.round(gap) : null,
      actionButtons: actionMetrics.slice(0, 3)
    };
  }, tabId);

  await browser.close();
  return metrics;
}

async function run() {
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const tabs = ['inventory', 'employees', 'expenses', 'bank', 'parties', 'vendors', 'dispatch', 'raw-materials'];
  const results = {};

  for (const t of tabs) {
    try {
      results[t] = await auditTab(t, auth);
      console.log(`[OK] ${t}:`, JSON.stringify(results[t]));
    } catch (e) {
      console.error(`[FAIL] ${t}:`, e.message);
    }
  }

  console.log('\nFINAL AUDIT RESULTS:\n' + JSON.stringify(results, null, 2));
}

run().catch(console.error);
