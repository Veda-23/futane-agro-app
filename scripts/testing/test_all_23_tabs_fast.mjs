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

const ALL_TABS = [
  "dashboard",
  "production",
  "monthly-production",
  "inventory",
  "machines",
  "raw-materials",
  "vendors",
  "sales",
  "dispatch",
  "transports",
  "drivers",
  "parties",
  "payments",
  "invoices",
  "billinghub",
  "bank",
  "expenses",
  "salaries",
  "employees",
  "reports",
  "analytics",
  "audit-logs",
  "settings"
];

async function runAudit() {
  console.log('Authenticating with backend...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Login successful:', auth.username, '| Role:', auth.role);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

  const page = await context.newPage();
  console.log('Opening application...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate((a) => {
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  const outDir = 'C:/Users/Vedant/.gemini/antigravity/brain/44d60365-f276-4857-be61-439f25b45663/all_tabs_audit';
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const report = [];
  let issuesFound = 0;

  for (const tab of ALL_TABS) {
    const tabStart = Date.now();
    process.stdout.write(`Testing tab [${tab}]... `);

    try {
      await page.evaluate((tabId) => {
        const btn = document.querySelector(`[data-tab="${tabId}"]`);
        if (btn) btn.click();
      }, tab);

      await page.waitForTimeout(700);

      const tableAudit = await page.evaluate((tabId) => {
        const allThs = Array.from(document.querySelectorAll('table thead th'));
        const visibleThs = allThs.filter(th => {
          const isOffsetVisible = th.offsetParent !== null;
          const rect = th.getBoundingClientRect();
          return isOffsetVisible && rect.height > 0 && rect.width > 0;
        });

        if (visibleThs.length === 0) {
          return {
            hasVisibleTable: false,
            thCount: 0,
            issues: []
          };
        }

        const issues = [];
        const thMetrics = visibleThs.map(th => {
          const s = window.getComputedStyle(th);
          const bgImg = s.backgroundImage;
          const color = s.color;
          const height = parseFloat(s.height);
          const fontSize = s.fontSize;
          const borderBottom = s.borderBottom;
          const text = th.innerText.trim();

          const isColorGreen = color === 'rgb(6, 78, 59)';
          const hasGradient = bgImg.includes('gradient') || s.backgroundColor === 'rgb(236, 253, 245)';
          const isHeightOk = height >= 38 && height <= 46;

          return {
            text,
            isColorGreen,
            hasGradient,
            isHeightOk,
            color,
            bgImg,
            height: s.height,
            fontSize,
            borderBottom
          };
        });

        const failedColor = thMetrics.filter(m => !m.isColorGreen && m.text.length > 0);
        const failedGrad = thMetrics.filter(m => !m.hasGradient);
        const failedHeight = thMetrics.filter(m => !m.isHeightOk);

        if (failedColor.length > 0) {
          issues.push(`${failedColor.length} visible THs have non-green color (found: ${failedColor[0].color} on "${failedColor[0].text}")`);
        }
        if (failedGrad.length > 0) {
          issues.push(`${failedGrad.length} visible THs lack emerald background`);
        }
        if (failedHeight.length > 0) {
          issues.push(`${failedHeight.length} visible THs height deviated (${failedHeight[0].height} vs 42px)`);
        }

        return {
          hasVisibleTable: true,
          thCount: visibleThs.length,
          sample: thMetrics.find(m => m.text.length > 0) || thMetrics[0],
          issues
        };
      }, tab);

      const elapsed = Date.now() - tabStart;
      const hasIssues = tableAudit.issues && tableAudit.issues.length > 0;
      if (hasIssues) {
        issuesFound += tableAudit.issues.length;
        console.log(`❌ ISSUES FOUND (${elapsed}ms):`, tableAudit.issues);
      } else {
        console.log(`✅ OK (${elapsed}ms) - ${tableAudit.hasVisibleTable ? tableAudit.thCount + ' visible headers verified' : 'Grid / KPI board (No data table)'}`);
      }

      if (['invoices', 'salaries', 'audit-logs', 'billinghub', 'production', 'inventory', 'sales', 'dispatch'].includes(tab)) {
        await page.screenshot({ path: path.join(outDir, `${tab}_verified_header.png`), fullPage: false });
      }

      report.push({
        tab,
        elapsedMs: elapsed,
        ...tableAudit
      });
    } catch (err) {
      console.log(`⚠️ Tab check error: ${err.message}`);
      report.push({
        tab,
        hasVisibleTable: false,
        error: err.message
      });
    }
  }

  console.log('\n======================================================');
  console.log(`FINAL RESULT: Total Issues Found Across All 23 Tabs = ${issuesFound}`);
  console.log('======================================================');

  const reportPath = path.join(outDir, 'audit_report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log('Saved detailed audit report to:', reportPath);

  await browser.close();
  return { issuesFound, report };
}

runAudit().then(res => {
  if (res.issuesFound > 0) {
    process.exit(2);
  }
  process.exit(0);
}).catch(err => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
