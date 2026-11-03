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

const TABS = [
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

async function runAudit() {
  console.log('=== 1. Authenticating as SUPER_ADMIN ===');
  let auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  if (!auth.token && auth.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: auth.username, otp: auth.tempOtp });
  }
  console.log('Authentication acquired:', auth.username || 'AUTH_OK');

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  // Test standard laptop resolution
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const results = [];
  const errors = [];

  page.on('pageerror', err => {
    errors.push(`[PageError] ${err.message}`);
  });

  page.on('console', msg => {
    if (msg.type() === 'error' && !msg.text().includes('favicon') && !msg.text().includes('404')) {
      errors.push(`[ConsoleError] ${msg.text()}`);
    }
  });

  try {
    console.log('Navigating to http://127.0.0.1:4300 ...');
    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1000);
    await page.evaluate((a) => {
      localStorage.setItem('user', JSON.stringify(a));
      localStorage.setItem('jwtToken', a.token || '');
      sessionStorage.setItem('user', JSON.stringify(a));
      sessionStorage.setItem('jwtToken', a.token || '');
      document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
    }, auth);

    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    console.log('\n=== 2. Auditing All 23 Tabs for Rendering, Responsiveness & Buttons ===\n');

    for (const tab of TABS) {
      const start = Date.now();
      const clicked = await page.evaluate((tabId) => {
        const el = document.querySelector(`li[data-tab="${tabId}"]`);
        if (el) {
          el.click();
          return true;
        }
        return false;
      }, tab.id);

      await page.waitForTimeout(500);

      const inspection = await page.evaluate((tabId) => {
        const bodyText = document.body.innerText || '';
        const buttons = Array.from(document.querySelectorAll('button:not([hidden]), .btn:not([hidden])'))
          .filter(b => b.offsetWidth > 0 && b.offsetHeight > 0);

        // Check if viewport has broken horizontal scroll
        const bodyOverflow = document.body.scrollWidth > (window.innerWidth + 2);
        const htmlOverflow = document.documentElement.scrollWidth > (window.innerWidth + 2);

        // Buttons styling audit: check cursor, font-weight, padding
        const brokenButtons = buttons.filter(b => {
          const s = window.getComputedStyle(b);
          return s.cursor !== 'pointer' && !b.disabled;
        });

        // Check if tables are wrapped with responsive overflow containers
        const tables = Array.from(document.querySelectorAll('table'));
        const tablesOutsideScroll = tables.filter(t => {
          let p = t.parentElement;
          while (p && p !== document.body) {
            const ps = window.getComputedStyle(p);
            if (ps.overflowX === 'auto' || ps.overflowX === 'scroll' || ps.overflow === 'auto') return false;
            p = p.parentElement;
          }
          return t.scrollWidth > window.innerWidth;
        });

        // Active tab check
        const activeItem = document.querySelector('.sidebar li.active');
        const activeTabAttr = activeItem ? activeItem.getAttribute('data-tab') : 'none';

        return {
          activeTabAttr,
          bodySnippet: bodyText.slice(0, 100).replace(/\s+/g, ' '),
          buttonCount: buttons.length,
          brokenButtonsCount: brokenButtons.length,
          hasHorizontalBlowout: bodyOverflow || htmlOverflow,
          unresponsiveTables: tablesOutsideScroll.length
        };
      }, tab.id);

      const elapsed = Date.now() - start;
      const isPassed = clicked &&
                       inspection.bodySnippet.length > 20 &&
                       !inspection.hasHorizontalBlowout &&
                       inspection.unresponsiveTables === 0;

      const record = {
        id: tab.id,
        name: tab.name,
        clicked,
        activeTab: inspection.activeTabAttr,
        buttons: inspection.buttonCount,
        hasHorizontalBlowout: inspection.hasHorizontalBlowout,
        unresponsiveTables: inspection.unresponsiveTables,
        passed: isPassed,
        latencyMs: elapsed
      };

      results.push(record);
      console.log(`[${isPassed ? 'PASS' : 'FAIL'}] Tab: ${tab.name.padEnd(20)} | Buttons: ${String(inspection.buttonCount).padStart(2)} | Blowout: ${inspection.hasHorizontalBlowout} | Time: ${elapsed}ms`);
    }

    // Now test compact viewport 1024x535 across key modules
    console.log('\n=== 3. Testing Compact Laptop Viewport (1024x535 / 150% DPI) ===\n');
    await page.setViewportSize({ width: 1024, height: 535 });
    await page.waitForTimeout(500);

    const keyTabsForCompact = ['dashboard', 'sales', 'invoices', 'production', 'analytics', 'inventory'];
    const compactResults = [];

    for (const tabId of keyTabsForCompact) {
      await page.evaluate((id) => {
        const el = document.querySelector(`li[data-tab="${id}"]`);
        if (el) el.click();
      }, tabId);
      await page.waitForTimeout(400);

      const compactCheck = await page.evaluate(() => {
        const bodyOverflow = document.body.scrollWidth > (window.innerWidth + 2);
        const htmlOverflow = document.documentElement.scrollWidth > (window.innerWidth + 2);
        return {
          hasBlowout: bodyOverflow || htmlOverflow,
          bodyScrollWidth: document.body.scrollWidth,
          innerWidth: window.innerWidth
        };
      });

      compactResults.push({ id: tabId, ...compactCheck });
      console.log(`Compact 1024x535 [${!compactCheck.hasBlowout ? 'PASS' : 'FAIL'}] Tab: ${tabId.padEnd(15)} | Body: ${compactCheck.bodyScrollWidth}px / ${compactCheck.innerWidth}px`);
    }

    const totalPassed = results.filter(r => r.passed).length;
    console.log('\n================================================================');
    console.log(`FULL UI AUDIT COMPLETED: ${totalPassed}/${TABS.length} Primary Modules Passed`);
    console.log(`Errors encountered: ${errors.length}`);
    console.log('================================================================');

    fs.writeFileSync('scripts/testing/audit_all_23_tabs_result.json', JSON.stringify({
      totalPassed,
      totalTabs: TABS.length,
      tabs: results,
      compact: compactResults,
      errors
    }, null, 2));

  } catch (err) {
    console.error('Fatal audit failure:', err);
  } finally {
    await browser.close();
  }
}

runAudit();
