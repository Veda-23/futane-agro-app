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

const ALL_TABS = [
  { id: 'dashboard', name: 'Dashboard' },
  { id: 'production', name: 'Production' },
  { id: 'monthly-production', name: 'Monthly Production' },
  { id: 'inventory', name: 'Inventory' },
  { id: 'machines', name: 'Machines' },
  { id: 'raw-materials', name: 'Raw Materials' },
  { id: 'vendors', name: 'Vendors' },
  { id: 'sales', name: 'Sales' },
  { id: 'dispatch', name: 'Dispatch' },
  { id: 'transports', name: 'Transports' },
  { id: 'drivers', name: 'Drivers' },
  { id: 'parties', name: 'Parties' },
  { id: 'payments', name: 'Payments' },
  { id: 'invoices', name: 'Invoices' },
  { id: 'billinghub', name: 'Billing Hub' },
  { id: 'bank', name: 'Bank Ledger' },
  { id: 'expenses', name: 'Expenses' },
  { id: 'salaries', name: 'Salaries' },
  { id: 'employees', name: 'Employees' },
  { id: 'reports', name: 'Reports & Export' },
  { id: 'analytics', name: 'Analytics & BI' },
  { id: 'audit-logs', name: 'Audit Logs' },
  { id: 'settings', name: 'Settings & Admin' }
];

async function auditAppUI() {
  console.log('================================================================');
  console.log('       FUTANE AGRO ERP: FULL UI, BUTTON & RESPONSIVE AUDIT      ');
  console.log('================================================================\n');

  console.log('--- Step 1: Acquiring SUPER_ADMIN Authentication ---');
  let auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  if (!auth.token && auth.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: auth.username, otp: auth.tempOtp });
  }
  console.log('Authenticated principal:', auth.username || 'AUTH_ACQUIRED');

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const auditReport = {
    timestamp: new Date().toISOString(),
    viewportsTested: ['1366x768', '1024x535'],
    totalTabs: ALL_TABS.length,
    tabsPassed: 0,
    tabsFailed: 0,
    tabsDetails: {},
    globalErrors: []
  };

  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });

  page.on('pageerror', err => {
    console.error('Page Uncaught Error:', err.message);
    auditReport.globalErrors.push(`[PageError] ${err.message}`);
  });

  page.on('console', msg => {
    if (msg.type() === 'error' && !msg.text().includes('favicon')) {
      auditReport.globalErrors.push(`[ConsoleError] ${msg.text()}`);
    }
  });

  try {
    console.log('--- Step 2: Seeding Session & Loading Application ---');
    await page.goto('http://127.0.0.1:4300');
    await page.evaluate((a) => {
      localStorage.setItem('user', JSON.stringify(a));
      localStorage.setItem('jwtToken', a.token || '');
      sessionStorage.setItem('user', JSON.stringify(a));
      sessionStorage.setItem('jwtToken', a.token || '');
      document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
    }, auth);

    await page.goto('http://127.0.0.1:4300');
    await page.waitForTimeout(2000);

    console.log('--- Step 3: Auditing All 23 Primary Modules ---');

    for (const tab of ALL_TABS) {
      console.log(`\nAuditing Tab [${tab.id}]: "${tab.name}"...`);
      const tabDetail = {
        name: tab.name,
        navigated: false,
        renderedContent: false,
        buttonCount: 0,
        buttonsSample: [],
        tablesResponsive: true,
        overflow1366: false,
        overflow1024: false,
        issues: []
      };

      // 1. Click Tab
      const clickSuccess = await page.evaluate((tabId) => {
        const item = document.querySelector(`li[data-tab="${tabId}"]`) ||
                     document.querySelector(`[data-tab="${tabId}"]`);
        if (item) {
          item.click();
          return true;
        }
        return false;
      }, tab.id);

      await page.waitForTimeout(600);
      tabDetail.navigated = clickSuccess;

      if (!clickSuccess) {
        tabDetail.issues.push(`Sidebar element data-tab="${tab.id}" not found`);
      }

      // 2. Measure layout & buttons at standard desktop 1366x768
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.waitForTimeout(300);

      const standardMetrics = await page.evaluate((tabId) => {
        const main = document.querySelector('.main-content') || document.body;
        const isHorizontalOverflow = main.scrollWidth > (window.innerWidth + 2);

        // Buttons audit
        const btns = Array.from(document.querySelectorAll('button:not([hidden]), .btn:not([hidden])'));
        const visibleBtns = btns.filter(b => {
          const style = window.getComputedStyle(b);
          return style.display !== 'none' && style.visibility !== 'hidden' && b.offsetWidth > 0;
        });

        const sample = visibleBtns.slice(0, 5).map(b => {
          const style = window.getComputedStyle(b);
          return {
            text: b.innerText.trim().slice(0, 25),
            cursor: style.cursor,
            bg: style.backgroundColor,
            borderRadius: style.borderRadius
          };
        });

        // Table audit
        const tables = Array.from(document.querySelectorAll('table'));
        const uncontainedTables = tables.filter(t => {
          const parent = t.parentElement;
          const parentStyle = parent ? window.getComputedStyle(parent) : null;
          return parentStyle && parentStyle.overflowX !== 'auto' && parentStyle.overflowX !== 'scroll' && t.scrollWidth > parent.clientWidth;
        });

        const bodySnippet = document.body.innerText.slice(0, 200).replace(/\s+/g, ' ');
        const hasContent = bodySnippet.length > 30;

        return {
          isHorizontalOverflow,
          buttonCount: visibleBtns.length,
          sample,
          uncontainedTablesCount: uncontainedTables.length,
          hasContent
        };
      }, tab.id);

      tabDetail.overflow1366 = standardMetrics.isHorizontalOverflow;
      tabDetail.buttonCount = standardMetrics.buttonCount;
      tabDetail.buttonsSample = standardMetrics.sample;
      tabDetail.renderedContent = standardMetrics.hasContent;
      if (standardMetrics.uncontainedTablesCount > 0) {
        tabDetail.tablesResponsive = false;
        tabDetail.issues.push(`${standardMetrics.uncontainedTablesCount} table(s) without responsive overflow wrappers`);
      }

      // 3. Measure layout & clipping at compact laptop 1024x535 (Exact user DPI scaled viewport)
      await page.setViewportSize({ width: 1024, height: 535 });
      await page.waitForTimeout(300);

      const compactMetrics = await page.evaluate(() => {
        const main = document.querySelector('.main-content') || document.body;
        const isHorizontalOverflow = main.scrollWidth > (window.innerWidth + 2);

        // Check if any card overflows the window boundary
        const cards = Array.from(document.querySelectorAll('.card, .powerbi-kpi-card, .powerbi-visual-card, .table-card'));
        const overflowingCards = cards.filter(c => {
          const rect = c.getBoundingClientRect();
          return rect.right > (window.innerWidth + 2);
        });

        return {
          isHorizontalOverflow,
          overflowingCardsCount: overflowingCards.length
        };
      });

      tabDetail.overflow1024 = compactMetrics.isHorizontalOverflow;
      if (compactMetrics.overflowingCardsCount > 0) {
        tabDetail.issues.push(`${compactMetrics.overflowingCardsCount} card(s) overflow right edge at 1024x535`);
      }

      const isTabOk = tabDetail.navigated &&
                      tabDetail.renderedContent &&
                      !tabDetail.overflow1366 &&
                      tabDetail.issues.length === 0;

      if (isTabOk) {
        auditReport.tabsPassed++;
        console.log(`  -> [PASS] "${tab.name}": Content OK, ${tabDetail.buttonCount} buttons styled, 0 horizontal overflow`);
      } else {
        auditReport.tabsFailed++;
        console.log(`  -> [FLAGGED] "${tab.name}": Issues ->`, tabDetail.issues);
      }

      auditReport.tabsDetails[tab.id] = tabDetail;
    }

    // Capture comprehensive snapshot of current view
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.screenshot({ path: 'scripts/testing/full_app_ui_audit_desktop.png' });
    await page.setViewportSize({ width: 1024, height: 535 });
    await page.screenshot({ path: 'scripts/testing/full_app_ui_audit_compact.png' });

    console.log('\n================================================================');
    console.log(`AUDIT COMPLETE: ${auditReport.tabsPassed}/${ALL_TABS.length} Tabs Passed`);
    console.log(`Global Exceptions: ${auditReport.globalErrors.length}`);
    console.log('================================================================\n');

  } catch (err) {
    console.error('Fatal during audit:', err);
    auditReport.fatalError = err.message;
  } finally {
    await browser.close();
    fs.writeFileSync('scripts/testing/full_app_ui_audit_result.json', JSON.stringify(auditReport, null, 2));
    console.log('Saved audit results to scripts/testing/full_app_ui_audit_result.json');
  }
}

auditAppUI();

