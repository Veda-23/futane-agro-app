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

async function runAudit() {
  console.log('Authenticating as SUPER_ADMIN...');
  let auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  if (!auth.token && auth.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: auth.username, otp: auth.tempOtp });
  }

  const browser = await chromium.launch({ headless: true });

  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });

  const tabIssues = [];
  let pageErrors = [];

  page.on('pageerror', err => {
    pageErrors.push(err.message);
  });

  page.on('console', msg => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('favicon') && !text.includes('404 (Not Found)') && !text.includes('websocket')) {
        pageErrors.push(`[Console Error] ${text}`);
      }
    }
  });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate((a) => {
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  console.log('\n========================================================');
  console.log('       FUTANE AGRO ERP: FULL UI SYSTEM AUDIT           ');
  console.log('========================================================\n');

  for (const tab of ALL_TABS) {
    pageErrors = [];
    
    // Click tab
    const clicked = await page.evaluate((tabId) => {
      const el = document.querySelector(`li[data-tab="${tabId}"]`) || document.querySelector(`[data-tab="${tabId}"]`);
      if (el) {
        el.click();
        return true;
      }
      return false;
    }, tab.id);

    await page.waitForTimeout(600);

    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const body = document.body;
      const hasHorizontalScroll = (doc.scrollWidth > window.innerWidth + 2) || (body.scrollWidth > window.innerWidth + 2);
      
      const buttons = Array.from(document.querySelectorAll('button:not([hidden]), .btn:not([hidden])'))
        .filter(b => b.offsetWidth > 0 && b.offsetHeight > 0);
      
      // Check table rows
      const table = document.querySelector('table');
      const tableRows = table ? table.querySelectorAll('tbody tr').length : 0;
      
      // Check for empty state component
      const hasEmptyState = !!document.querySelector('app-empty-state');

      return {
        hasHorizontalScroll,
        scrollWidth: Math.max(doc.scrollWidth, body.scrollWidth),
        windowWidth: window.innerWidth,
        buttonCount: buttons.length,
        hasTable: !!table,
        tableRows,
        hasEmptyState
      };
    });

    const isHealthy = !metrics.hasHorizontalScroll && pageErrors.length === 0;
    const issueItem = {
      tab: tab.name,
      id: tab.id,
      clicked,
      hasHorizontalScroll: metrics.hasHorizontalScroll,
      scrollWidth: metrics.scrollWidth,
      windowWidth: metrics.windowWidth,
      buttonCount: metrics.buttonCount,
      hasTable: metrics.hasTable,
      tableRows: metrics.tableRows,
      hasEmptyState: metrics.hasEmptyState,
      errors: [...pageErrors],
      status: isHealthy ? 'PASS' : 'ISSUE'
    };

    tabIssues.push(issueItem);
    console.log(`[${issueItem.status}] ${tab.name.padEnd(22)} | Buttons: ${String(metrics.buttonCount).padStart(3)} | Rows: ${String(metrics.tableRows).padStart(2)} | Overflow: ${metrics.hasHorizontalScroll ? 'YES (' + metrics.scrollWidth + 'px)' : 'NO '} | Errors: ${pageErrors.length}`);
    if (pageErrors.length > 0) {
      console.log(`       -> Errors: ${pageErrors.join('; ')}`);
    }
  }

  console.log('\n========================================================');
  console.log('AUDIT SUMMARY:');
  const issues = tabIssues.filter(t => t.status === 'ISSUE');
  console.log(`Total Tabs Audited: ${tabIssues.length}`);
  console.log(`Total Passed: ${tabIssues.length - issues.length}`);
  console.log(`Total Issues Found: ${issues.length}`);
  if (issues.length > 0) {
    console.log('Issues breakdown:');
    issues.forEach(iss => {
      console.log(`- ${iss.tab}: Overflow=${iss.hasHorizontalScroll}, Errors=${iss.errors.length}`);
    });
  }
  console.log('========================================================\n');

  await browser.close();
}

runAudit().catch(err => {
  console.error('Audit failed to run:', err);
  process.exit(1);
});
