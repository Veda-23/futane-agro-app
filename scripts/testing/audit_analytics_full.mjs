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

async function auditAnalytics() {
  console.log('--- 1. Authenticating as SUPER_ADMIN ---');
  let auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  if (!auth.token && auth.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: auth.username, otp: auth.tempOtp });
  }
  console.log('Authenticated as:', auth.username || auth);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1024, height: 535 } }); // User exact compact viewport

  const results = {
    authSuccess: !!auth.token,
    activeTabVerified: false,
    subtabs: {},
    slicers: {},
    shiftInteractiveFilter: {},
    clippingReport: {},
    auditPassed: false
  };

  try {
    console.log('--- 2. Seeding Authentication Session ---');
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

    console.log('--- 3. Navigating to Analytics & BI Tab ---');
    await page.evaluate(() => {
      const el = document.querySelector('li[data-tab="analytics"]') ||
                 Array.from(document.querySelectorAll('button, a, li')).find(e => (e.innerText || '').includes('Analytics'));
      if (el) el.click();
    });
    await page.waitForTimeout(2000);

    const activeTab = await page.evaluate(() => {
      const active = document.querySelector('.sidebar li.active');
      return active ? active.getAttribute('data-tab') : 'none';
    });
    console.log('Active Tab:', activeTab);
    results.activeTabVerified = (activeTab === 'analytics');

    console.log('--- 4. Auditing All 7 Executive BI Subtabs ---');
    const modes = [
      { id: 'cockpit', name: 'Telemetry Cockpit', keyText: 'FINISHED CRATES OUTPUT' },
      { id: 'financial', name: 'Crate Margins & Working Capital', keyText: 'Gross Margin' },
      { id: 'fleet', name: 'Fleet SCADA Grid', keyText: 'SCADA Fleet Telemetry' },
      { id: 'inventory-flow', name: 'Inventory & Silo Telemetry', keyText: 'Raw Polymer Silos' },
      { id: 'customer-analytics', name: 'Customer Analytics', keyText: 'Corporate Buyer Volume' },
      { id: 'reports', name: 'Reports & Ledgers Grid', keyText: 'Sales Velocity' },
      { id: 'embed', name: 'Power BI / Grafana Embed', keyText: 'Power BI Workspace' }
    ];

    for (const m of modes) {
      console.log(`Testing subtab: [${m.id}] ${m.name}...`);
      const switchResult = await page.evaluate((modeId) => {
        const btn = document.getElementById(`btn-view-${modeId}`) ||
                    document.querySelector(`[data-subtab="${modeId}"]`);
        if (btn) {
          btn.click();
          return { found: true, label: btn.innerText.trim() };
        }
        return { found: false };
      }, m.id);

      await page.waitForTimeout(600);

      const verifyContent = await page.evaluate((expected) => {
        const txt = document.body.innerText;
        return {
          hasExpected: txt.includes(expected),
          textSnippet: txt.slice(0, 300).replace(/\s+/g, ' ')
        };
      }, m.keyText);

      results.subtabs[m.id] = {
        clicked: switchResult.found,
        label: switchResult.label || 'N/A',
        renderedData: verifyContent.hasExpected
      };
      console.log(`  -> Subtab [${m.id}]: rendered=${verifyContent.hasExpected}`);
    }

    console.log('--- 5. Testing Interactive Period Slicer Reactivity ---');
    // Switch back to cockpit
    await page.evaluate(() => {
      const b = document.getElementById('btn-view-cockpit');
      if (b) b.click();
    });
    await page.waitForTimeout(600);

    const slicerOutputs = await page.evaluate(async () => {
      const select = document.getElementById('analytics-time-slicer') ||
                     document.querySelector('select[name="analyticsPeriod"]');
      if (!select) return { found: false };

      const out = {};
      const grains = ['today', 'month', 'quarter', 'year'];
      for (const g of grains) {
        select.value = g;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 200));
        const kpi = document.querySelector('.production-card .kpi-value');
        const badge = document.querySelector('.production-card .kpi-meta');
        out[g] = {
          crates: kpi ? kpi.innerText.trim() : 'N/A',
          meta: badge ? badge.innerText.trim().replace(/\s+/g, ' ') : 'N/A'
        };
      }
      // Reset to month
      select.value = 'month';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return { found: true, out };
    });
    results.slicers = slicerOutputs;
    console.log('Slicer outputs:', slicerOutputs);

    console.log('--- 6. Testing Interactive Shift Row Click & Dimming Filter ---');
    const shiftTest = await page.evaluate(async () => {
      const rows = Array.from(document.querySelectorAll('.interactive-shift-row, .shift-row, .bar-chart-row'));
      if (rows.length === 0) return { error: 'No interactive shift rows found' };

      // Click first row (Morning Shift)
      rows[0].click();
      await new Promise(r => setTimeout(r, 300));

      const isFirstSelected = !rows[0].classList.contains('is-dimmed');
      const isSecondDimmed = rows[1] ? rows[1].classList.contains('is-dimmed') : false;

      // Check reset button
      const resetBtn = document.getElementById('btn-reset-slicers') ||
                       Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Reset Slicer'));
      let wasReset = false;
      if (resetBtn) {
        resetBtn.click();
        await new Promise(r => setTimeout(r, 200));
        wasReset = true;
      }

      return {
        totalRows: rows.length,
        firstActive: isFirstSelected,
        secondDimmed: isSecondDimmed,
        resetButtonFound: !!resetBtn,
        resetClicked: wasReset
      };
    });
    results.shiftInteractiveFilter = shiftTest;
    console.log('Shift filter test:', shiftTest);

    console.log('--- 7. Auditing Responsive Layout & Data Clipping at 1024x535 ---');
    const clippingAudit = await page.evaluate(() => {
      const allLabels = Array.from(document.querySelectorAll('.bar-label, .bar-meta, .kpi-card, .powerbi-card, .shift-row'));
      const overflowing = [];

      for (const el of allLabels) {
        const rect = el.getBoundingClientRect();
        if (rect.right > (window.innerWidth + 2)) {
          overflowing.push({
            tag: el.tagName,
            cls: el.className,
            text: el.innerText.slice(0, 30),
            overflowPixels: Math.round(rect.right - window.innerWidth)
          });
        }
      }

      // Read exact shift output strings to verify full crate numbers are visible
      const shiftTexts = Array.from(document.querySelectorAll('.shift-row, .bar-row')).map(r => r.innerText.trim().replace(/\s+/g, ' '));

      return {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        overflowingElementsCount: overflowing.length,
        overflowing,
        shiftTexts
      };
    });
    results.clippingReport = clippingAudit;
    console.log('Clipping Audit (1024x535):', clippingAudit);

    // Take screenshot of 100% viewport at 1024x535
    await page.screenshot({ path: 'scripts/testing/analytics_audit_1024x535.png' });
    console.log('Saved screenshot to scripts/testing/analytics_audit_1024x535.png');

    const allSubtabsRendered = Object.values(results.subtabs).every(t => t.renderedData);
    results.auditPassed = results.activeTabVerified && allSubtabsRendered && (clippingAudit.overflowingElementsCount === 0);

  } catch (err) {
    console.error('Fatal during audit:', err);
    results.fatalError = err.message;
  } finally {
    await browser.close();
    fs.writeFileSync('scripts/testing/analytics_audit_final_result.json', JSON.stringify(results, null, 2));
    console.log('Audit completed. Result written to scripts/testing/analytics_audit_final_result.json');
    console.log('OVERALL AUDIT PASSED:', results.auditPassed);
  }
}

auditAnalytics();
