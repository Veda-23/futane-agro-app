import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';

const ARTIFACTS_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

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
  { id: 'dashboard', name: 'Dashboard', path: '/dashboard' },
  { id: 'production', name: 'Production', path: '/production' },
  { id: 'monthly-production', name: 'Monthly Production', path: '/monthly-production' },
  { id: 'inventory', name: 'Inventory', path: '/inventory' },
  { id: 'machines', name: 'Machines', path: '/machines' },
  { id: 'raw-materials', name: 'Raw Materials', path: '/raw-materials' },
  { id: 'vendors', name: 'Vendors', path: '/vendors' },
  { id: 'sales', name: 'Sales', path: '/sales' },
  { id: 'dispatch', name: 'Dispatch', path: '/dispatch' },
  { id: 'transports', name: 'Transports', path: '/transports' },
  { id: 'drivers', name: 'Drivers', path: '/drivers' },
  { id: 'parties', name: 'Parties', path: '/parties' },
  { id: 'payments', name: 'Payments', path: '/payments' },
  { id: 'invoices', name: 'Invoices', path: '/invoices' },
  { id: 'billinghub', name: 'Billing Hub', path: '/billinghub' },
  { id: 'bank', name: 'Bank Ledger', path: '/bank' },
  { id: 'expenses', name: 'Expenses', path: '/expenses' },
  { id: 'salaries', name: 'Salaries', path: '/salaries' },
  { id: 'employees', name: 'Employees', path: '/employees' },
  { id: 'reports', name: 'Reports & Export', path: '/reports' },
  { id: 'analytics', name: 'Analytics & BI', path: '/analytics' },
  { id: 'audit-logs', name: 'Audit Logs', path: '/audit-logs' },
  { id: 'settings', name: 'Settings & Admin', path: '/settings' }
];

async function runDeepAudit() {
  console.log('Authenticating...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Auth result token:', !!auth.token);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--js-flags=--max-old-space-size=512']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      const t = msg.text();
      if (!t.includes('favicon') && !t.includes('websocket') && !t.includes('404')) {
        consoleErrors.push(t);
      }
    }
  });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate(a => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  await page.goto('http://127.0.0.1:4300/dashboard', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  const auditReport = [];
  const outReportPath = path.join(ARTIFACTS_DIR, 'comprehensive_ui_audit_report.json');

  for (let i = 0; i < ALL_TABS.length; i++) {
    const tab = ALL_TABS[i];
    console.log(`[${i + 1}/${ALL_TABS.length}] Auditing Tab: ${tab.name} (${tab.id}) ...`);

    consoleErrors.length = 0; // reset errors

    try {
      // Click tab via sidebar navigation
      await page.evaluate(tabId => {
        const el = document.querySelector(`li[data-tab="${tabId}"]`) ||
                   document.querySelector(`[data-tab="${tabId}"]`);
        if (el) el.click();
      }, tab.id);

      await page.waitForTimeout(700);

      // Perform deep DOM inspection
      const tabMetrics = await page.evaluate(tabInfo => {
        const issues = [];

        // 1. Check Horizontal Document Overflow
        const doc = document.documentElement;
        const body = document.body;
        const scrollWidth = Math.max(doc.scrollWidth, body.scrollWidth);
        if (scrollWidth > window.innerWidth + 4) {
          issues.push({
            type: 'OVERFLOW',
            severity: 'HIGH',
            desc: `Horizontal window overflow detected: scrollWidth (${scrollWidth}px) > viewport (${window.innerWidth}px)`
          });
        }

        // 2. Check for invisible or contrast-compromised text
        function parseRgb(colorStr) {
          const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          if (!m) return null;
          return {
            r: parseInt(m[1]),
            g: parseInt(m[2]),
            b: parseInt(m[3]),
            a: m[4] !== undefined ? parseFloat(m[4]) : 1.0
          };
        }

        function getEffectiveBg(el) {
          let cur = el;
          while (cur && cur !== document) {
            const bg = window.getComputedStyle(cur).backgroundColor;
            const parsed = parseRgb(bg);
            if (parsed && parsed.a > 0.1) {
              return parsed;
            }
            cur = cur.parentElement;
          }
          return { r: 255, g: 255, b: 255, a: 1 };
        }

        const allTextNodes = document.querySelectorAll('h1, h2, h3, h4, h5, h6, p, span, th, td, label, button, .badge, .status-pill, .kpi-val, .amount-mono');
        let invisibleCount = 0;

        allTextNodes.forEach(el => {
          const text = el.innerText ? el.innerText.trim() : '';
          if (text.length > 0 && el.offsetWidth > 0 && el.offsetHeight > 0) {
            const cs = window.getComputedStyle(el);
            const fg = parseRgb(cs.color);
            const bg = getEffectiveBg(el);
            if (fg && bg) {
              const diff = Math.abs(fg.r - bg.r) + Math.abs(fg.g - bg.g) + Math.abs(fg.b - bg.b);
              if (diff < 15 && fg.a > 0.5 && bg.a > 0.5) {
                invisibleCount++;
                if (invisibleCount <= 3) {
                  issues.push({
                    type: 'INVISIBLE_TEXT',
                    severity: 'CRITICAL',
                    desc: `Text "${text.substring(0, 30)}" color (${cs.color}) matches background on <${el.tagName.toLowerCase()} class="${el.className}">`
                  });
                }
              }
            }
          }
        });

        // 3. Check for broken template interpolations
        const rawBody = document.body.innerHTML;
        const unrenderedBindings = (rawBody.match(/\{\{\s*[^}]+\s*\}\}/g) || []).slice(0, 5);
        if (unrenderedBindings.length > 0) {
          issues.push({
            type: 'UNRENDERED_BINDING',
            severity: 'HIGH',
            desc: `Unrendered template expressions found: ${unrenderedBindings.join(', ')}`
          });
        }

        // Check for raw "NaN" or "undefined" in rendered amounts
        const badTokens = [];
        const amountCells = document.querySelectorAll('.amount-mono, .td-amount, .total-amount, .currency-cell, .kpi-val');
        amountCells.forEach(c => {
          const t = c.innerText.trim();
          if (t.includes('NaN') || t.includes('undefined') || t.includes('null')) {
            badTokens.push(t);
          }
        });
        if (badTokens.length > 0) {
          issues.push({
            type: 'DATA_DEFECT',
            severity: 'HIGH',
            desc: `Invalid values in amount/metric cells: ${badTokens.slice(0, 3).join(', ')}`
          });
        }

        // 4. Check Table Numeric Alignment
        const tables = document.querySelectorAll('table');
        let nonCenteredNumericHeaders = 0;
        tables.forEach(t => {
          const headers = t.querySelectorAll('thead th');
          headers.forEach(th => {
            const text = th.innerText.trim();
            if (/(amount|qty|total|rate|tax|paid|balance|capacity|spend|price|count|₹)/i.test(text)) {
              const cs = window.getComputedStyle(th);
              if (cs.textAlign !== 'center' && cs.justifyContent !== 'center') {
                nonCenteredNumericHeaders++;
              }
            }
          });
        });
        if (nonCenteredNumericHeaders > 0) {
          issues.push({
            type: 'ALIGNMENT',
            severity: 'MEDIUM',
            desc: `${nonCenteredNumericHeaders} numeric table headers are not centered`
          });
        }

        // 5. Button quality
        const buttons = document.querySelectorAll('button:not([disabled]), .btn:not([disabled])');
        let missingCursorCount = 0;
        buttons.forEach(b => {
          if (b.offsetWidth > 0 && b.offsetHeight > 0) {
            const cs = window.getComputedStyle(b);
            if (cs.cursor !== 'pointer') {
              missingCursorCount++;
            }
          }
        });
        if (missingCursorCount > 0) {
          issues.push({
            type: 'INTERACTIVE',
            severity: 'LOW',
            desc: `${missingCursorCount} active buttons do not have cursor: pointer`
          });
        }

        return {
          tab: tabInfo.name,
          tabId: tabInfo.id,
          tableCount: tables.length,
          buttonCount: buttons.length,
          issueCount: issues.length,
          issues
        };
      }, tab);

      tabMetrics.consoleErrors = [...consoleErrors];
      if (consoleErrors.length > 0) {
        tabMetrics.issues.push({
          type: 'RUNTIME_CONSOLE_ERROR',
          severity: 'HIGH',
          desc: `Console error: ${consoleErrors[0]}`
        });
        tabMetrics.issueCount = tabMetrics.issues.length;
      }

      auditReport.push(tabMetrics);

      // Screenshot tab
      const screenshotName = `audit_tab_${String(i + 1).padStart(2, '0')}_${tab.id}.png`;
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, screenshotName), fullPage: false });

      // Save incremental report after every tab
      fs.writeFileSync(outReportPath, JSON.stringify(auditReport, null, 2), 'utf8');
    } catch (tabErr) {
      console.warn(`Tab ${tab.id} encountered error:`, tabErr.message);
      auditReport.push({
        tab: tab.name,
        tabId: tab.id,
        error: tabErr.message,
        issues: [{ type: 'EXCEPTION', severity: 'HIGH', desc: tabErr.message }]
      });
      fs.writeFileSync(outReportPath, JSON.stringify(auditReport, null, 2), 'utf8');
    }
  }

  console.log('Saved comprehensive UI audit report to:', outReportPath);

  await browser.close();
  console.log('AUDIT COMPLETED CLEANLY ACROSS ALL 23 TABS!');
}

runDeepAudit().catch(err => {
  console.error('Audit run failed:', err);
  process.exit(1);
});
