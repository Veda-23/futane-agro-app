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

async function verifyPowerBiTab() {
  console.log('=== 1. Authenticating as SUPER_ADMIN ===');
  let auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  if (!auth.token && auth.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: auth.username, otp: auth.tempOtp });
  }
  console.log('Authenticated as:', auth.username || auth);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const audit = {
    tabSwitched: false,
    noBlockedGrafanaIframe: false,
    realDataRendered: {},
    periodSlicerReactivity: {},
    shiftSlicerReactivity: {},
    modelSlicerReactivity: {},
    resetWorked: false,
    auditSuccess: false
  };

  try {
    await page.goto('http://127.0.0.1:4300');
    await page.evaluate((a) => {
      localStorage.setItem('user', JSON.stringify(a));
      localStorage.setItem('jwtToken', a.token || '');
      sessionStorage.setItem('user', JSON.stringify(a));
      sessionStorage.setItem('jwtToken', a.token || '');
      document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
    }, auth);

    await page.goto('http://127.0.0.1:4300');
    await page.waitForTimeout(1500);

    // Switch to Analytics tab
    console.log('=== 2. Navigating to Analytics & BI Tab ===');
    await page.evaluate(() => {
      const el = document.querySelector('li[data-tab="analytics"]') ||
                 Array.from(document.querySelectorAll('button, a, li')).find(e => (e.innerText || '').includes('Analytics'));
      if (el) el.click();
    });
    await page.waitForTimeout(1500);

    // Click on Executive Power BI Suite subtab (#btn-view-embed)
    console.log('=== 3. Clicking Executive Power BI Suite Tab ===');
    await page.evaluate(() => {
      const btn = document.getElementById('btn-view-embed');
      if (btn) btn.click();
    });
    await page.waitForTimeout(1200);

    // Verify Tab Content
    const tabCheck = await page.evaluate(() => {
      const text = document.body.innerText;
      const iframe = document.querySelector('iframe');
      const isGrafanaIframe = iframe && iframe.src && (iframe.src.includes('3000') || iframe.src.includes('grafana'));
      const hasBlockedContentText = text.includes('This content is blocked') || text.includes('Contact the site owner');

      const hasRevenueKpi = text.includes('NET SALES REVENUE');
      const hasEbitdaKpi = text.includes('OPERATING EBITDA');
      const hasOutputKpi = text.includes('FINISHED CRATES OUTPUT');
      const hasModelsList = text.includes('Crate Product Line Contribution') || text.includes('Apple Crates');
      const hasShiftMatrix = text.includes('Factory Shift Production') || text.includes('Morning Shift');

      // Read current KPI values
      const revKpi = document.querySelector('.bi-revenue-card .kpi-value')?.innerText.trim() || 'N/A';
      const ebitdaKpi = document.querySelector('.bi-ebitda-card .kpi-value')?.innerText.trim() || 'N/A';
      const outputKpi = document.querySelector('.bi-output-card .kpi-value')?.innerText.trim() || 'N/A';

      return {
        isGrafanaIframe: !!isGrafanaIframe,
        hasBlockedContentText,
        hasRevenueKpi,
        hasEbitdaKpi,
        hasOutputKpi,
        hasModelsList,
        hasShiftMatrix,
        revKpi,
        ebitdaKpi,
        outputKpi
      };
    });

    audit.noBlockedGrafanaIframe = !tabCheck.isGrafanaIframe && !tabCheck.hasBlockedContentText;
    audit.realDataRendered = tabCheck;
    console.log('Tab Rendering Check:', tabCheck);

    // Test 4: Period Slicer Reactivity in this tab
    console.log('=== 4. Testing Period Slicer Reactivity in Power BI Tab ===');
    const periodTest = await page.evaluate(async () => {
      const sel = document.getElementById('analytics-time-slicer');
      if (!sel) return { error: 'Period select not found' };

      const results = {};
      for (const val of ['today', 'month', 'quarter', 'year']) {
        sel.value = val;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 200));
        const rev = document.querySelector('.bi-revenue-card .kpi-value')?.innerText.trim();
        const crates = document.querySelector('.bi-output-card .kpi-value')?.innerText.trim();
        results[val] = { rev, crates };
      }
      // Reset back to month
      sel.value = 'month';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return results;
    });
    audit.periodSlicerReactivity = periodTest;
    console.log('Period Slicer Results:', periodTest);

    // Test 5: Factory Shift Slicer Reactivity
    console.log('=== 5. Testing Shift Slicer Reactivity in Power BI Tab ===');
    const shiftTest = await page.evaluate(async () => {
      const sel = document.getElementById('analytics-shift-slicer');
      if (!sel) return { error: 'Shift select not found' };

      sel.value = 'Morning Shift';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => setTimeout(r, 200));

      const morningRev = document.querySelector('.bi-revenue-card .kpi-value')?.innerText.trim();
      const morningCrates = document.querySelector('.bi-output-card .kpi-value')?.innerText.trim();
      const chipText = document.querySelector('.shift-chip')?.innerText.trim();

      // Reset
      sel.value = 'all';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return { morningRev, morningCrates, chipText };
    });
    audit.shiftSlicerReactivity = shiftTest;
    console.log('Shift Slicer Results:', shiftTest);

    // Test 6: Crate Model Slicer Reactivity
    console.log('=== 6. Testing Crate Model Slicer Reactivity in Power BI Tab ===');
    const modelTest = await page.evaluate(async () => {
      const sel = document.getElementById('analytics-model-slicer');
      if (!sel) return { error: 'Model select not found' };

      sel.value = 'Apple Crates';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => setTimeout(r, 200));

      const appleRev = document.querySelector('.bi-revenue-card .kpi-value')?.innerText.trim();
      const appleCrates = document.querySelector('.bi-output-card .kpi-value')?.innerText.trim();
      const modelChipText = document.querySelector('.model-chip')?.innerText.trim();

      // Click Reset Slicers button
      const resetBtn = document.getElementById('btn-reset-slicers') || document.getElementById('btn-asb-reset');
      let wasReset = false;
      if (resetBtn) {
        resetBtn.click();
        await new Promise(r => setTimeout(r, 200));
        wasReset = true;
      }

      return { appleRev, appleCrates, modelChipText, wasReset };
    });
    audit.modelSlicerReactivity = modelTest;
    audit.resetWorked = modelTest.wasReset;
    console.log('Model Slicer Results:', modelTest);

    // Save screenshot
    await page.screenshot({ path: 'scripts/testing/powerbi_real_data_tab_verified.png', fullPage: false });
    console.log('Screenshot saved to scripts/testing/powerbi_real_data_tab_verified.png');

    audit.auditSuccess = audit.noBlockedGrafanaIframe &&
                         tabCheck.hasRevenueKpi &&
                         tabCheck.hasEbitdaKpi &&
                         audit.resetWorked;

  } catch (err) {
    console.error('Audit exception:', err);
    audit.error = err.message;
  } finally {
    await browser.close();
    fs.writeFileSync('scripts/testing/powerbi_real_data_audit_result.json', JSON.stringify(audit, null, 2));
    console.log('OVERALL POWER BI TAB AUDIT SUCCESS:', audit.auditSuccess);
  }
}

verifyPowerBiTab();

