const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../frontend/node_modules/@playwright/test'));
const fs = require('fs');

async function runAudit() {
  console.log('=== FUTANE AGRO ERP: ANALYTICS & BI COMPREHENSIVE AUDIT ===');
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const context = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 1
  });

  const page = await context.newPage();
  const results = {
    subtabs: {},
    slicers: {},
    shiftFiltering: {},
    responsiveClipping: {},
    errors: []
  };

  page.on('console', msg => {
    if (msg.type() === 'error') {
      results.errors.push(`Console Error: ${msg.text()}`);
    }
  });

  page.on('pageerror', err => {
    results.errors.push(`Page Uncaught Exception: ${err.message}`);
  });

  try {
    console.log('Navigating to http://127.0.0.1:4300 ...');
    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForTimeout(2000);

    // Bypass login if modal or form is present
    const isLoginVisible = await page.evaluate(() => {
      const form = document.querySelector('form');
      return form && (form.innerText.includes('Sign In') || form.innerText.includes('Login'));
    });

    if (isLoginVisible) {
      console.log('Login form detected, logging in...');
      await page.fill('input[type="text"], input[name="username"], input[type="email"]', 'vedant');
      await page.fill('input[type="password"]', 'vedant123');
      await page.click('button[type="submit"]');
      await page.waitForTimeout(2500);
    }

    // Switch to Analytics tab
    console.log('Switching to Analytics tab...');
    await page.evaluate(() => {
      // Find navigation button with 'Analytics'
      const navButtons = Array.from(document.querySelectorAll('button, a, [role="button"], .nav-item'));
      const analyticsBtn = navButtons.find(b => b.innerText && b.innerText.includes('Analytics'));
      if (analyticsBtn) analyticsBtn.click();
    });
    await page.waitForTimeout(1500);

    // Verify Analytics view is active
    const isAnalyticsActive = await page.evaluate(() => {
      const heading = document.querySelector('h1, h2, .page-title, .module-title');
      return document.body.innerText.includes('Analytics & BI') || (heading && heading.innerText.includes('Analytics'));
    });
    console.log('Is Analytics active:', isAnalyticsActive);

    // Check 1: Audit all 7 Subtabs
    const subtabs = ['cockpit', 'financial', 'fleet', 'inventory-flow', 'customer-analytics', 'reports', 'embed'];
    for (const tab of subtabs) {
      console.log(`Auditing subtab [${tab}]...`);
      const tabRenderResult = await page.evaluate((tabKey) => {
        const btn = document.querySelector(`[data-subtab="${tabKey}"]`) ||
                    Array.from(document.querySelectorAll('.subtab-btn, .tab-btn, button')).find(b => {
                      const txt = (b.innerText || '').toLowerCase();
                      if (tabKey === 'cockpit') return txt.includes('cockpit') || txt.includes('telemetry');
                      if (tabKey === 'financial') return txt.includes('financial') || txt.includes('margin');
                      if (tabKey === 'fleet') return txt.includes('fleet') || txt.includes('scada');
                      if (tabKey === 'inventory-flow') return txt.includes('inventory') || txt.includes('silo');
                      if (tabKey === 'customer-analytics') return txt.includes('customer') || txt.includes('velocity');
                      if (tabKey === 'reports') return txt.includes('report') || txt.includes('ledger');
                      if (tabKey === 'embed') return txt.includes('embed') || txt.includes('power bi');
                      return false;
                    });
        if (btn) {
          btn.click();
          return { found: true, text: btn.innerText.trim() };
        }
        return { found: false };
      }, tab);

      await page.waitForTimeout(1000);

      // Verify content presence
      const contentCheck = await page.evaluate((tabKey) => {
        const bodyText = document.body.innerText;
        let hasContent = false;
        let preview = '';
        if (tabKey === 'cockpit') {
          hasContent = bodyText.includes('FINISHED CRATES OUTPUT') || bodyText.includes('Production Output by Shift');
          preview = 'KPI cards + Shift distribution';
        } else if (tabKey === 'financial') {
          hasContent = bodyText.includes('Gross Margin') || bodyText.includes('Working Capital') || bodyText.includes('Debtor Aging');
          preview = 'Margins & Working Capital buckets';
        } else if (tabKey === 'fleet') {
          hasContent = bodyText.includes('Injection Line') || bodyText.includes('SCADA') || bodyText.includes('INJ-');
          preview = 'Injection line SCADA grid';
        } else if (tabKey === 'inventory-flow') {
          hasContent = bodyText.includes('Silo') || bodyText.includes('Polymer Stock') || bodyText.includes('Warehouse Bay');
          preview = 'Silo telemetry & Bay utilization';
        } else if (tabKey === 'customer-analytics') {
          hasContent = bodyText.includes('Corporate Buyers') || bodyText.includes('OTIF') || bodyText.includes('Dispatch Route');
          preview = 'Customer volume & OTIF routes';
        } else if (tabKey === 'reports') {
          hasContent = bodyText.includes('Production Ledgers') || bodyText.includes('Sales') || bodyText.includes('Shift Ledger');
          preview = 'Data tables & Ledgers';
        } else if (tabKey === 'embed') {
          hasContent = bodyText.includes('Power BI') || bodyText.includes('Grafana') || bodyText.includes('iframe');
          preview = 'Executive BI Embed preview';
        }
        return { hasContent, preview };
      }, tab);

      results.subtabs[tab] = {
        clicked: tabRenderResult.found,
        rendered: contentCheck.hasContent,
        preview: contentCheck.preview
      };
      console.log(`Subtab ${tab}: clicked=${tabRenderResult.found}, rendered=${contentCheck.hasContent} (${contentCheck.preview})`);
    }

    // Return to Cockpit for Slicer & Shift tests
    await page.evaluate(() => {
      const cockpitBtn = Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').toLowerCase().includes('telemetry') || (b.innerText || '').toLowerCase().includes('cockpit'));
      if (cockpitBtn) cockpitBtn.click();
    });
    await page.waitForTimeout(1000);

    // Check 2: Dynamic Slicers Test (Period Slicer)
    console.log('Testing dynamic period slicer options...');
    const periodValues = await page.evaluate(async () => {
      const select = document.querySelector('select[name="analyticsPeriod"]') ||
                     Array.from(document.querySelectorAll('select')).find(s => s.parentElement && s.parentElement.innerText.includes('PERIOD'));
      if (!select) return { error: 'Period select not found' };

      const out = {};
      const options = ['month', 'today', 'quarter', 'year'];
      for (const opt of options) {
        select.value = opt;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        // wait brief microtask
        await new Promise(r => setTimeout(r, 200));
        const kpi = document.querySelector('.kpi-value, .powerbi-card .value, [data-kpi="crates"]') || document.querySelector('.powerbi-card');
        out[opt] = kpi ? kpi.innerText.trim() : 'N/A';
      }
      // Reset to month
      select.value = 'month';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return out;
    });
    results.slicers.period = periodValues;
    console.log('Period Slicer Output:', periodValues);

    // Check 3: Shift Click-to-Filter and Dimming
    console.log('Testing shift click-to-filter...');
    const shiftFilterResult = await page.evaluate(async () => {
      const shiftRows = Array.from(document.querySelectorAll('.shift-row, [data-shift], .bar-row-interactive'));
      if (shiftRows.length === 0) return { error: 'Interactive shift rows not found' };

      // Click first shift row (Morning)
      shiftRows[0].click();
      await new Promise(r => setTimeout(r, 300));

      const isMorningActive = shiftRows[0].classList.contains('active-filter') || shiftRows[0].classList.contains('active');
      const isOthersDimmed = shiftRows[1] ? shiftRows[1].classList.contains('dimmed') : false;

      // Look for Reset Slicers button
      const resetBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Reset Slicer') || b.innerText.includes('Reset'));
      let resetClicked = false;
      if (resetBtn) {
        resetBtn.click();
        await new Promise(r => setTimeout(r, 200));
        resetClicked = true;
      }

      return {
        rowCount: shiftRows.length,
        firstShiftSelected: isMorningActive,
        otherShiftDimmed: isOthersDimmed,
        resetButtonPresent: !!resetBtn,
        resetClicked
      };
    });
    results.shiftFiltering = shiftFilterResult;
    console.log('Shift Filtering Result:', shiftFilterResult);

    // Check 4: Responsive Clipping Measurement at 1024x535 (Exact user viewport)
    await page.setViewportSize({ width: 1024, height: 535 });
    await page.waitForTimeout(1000);

    const clippingCheck = await page.evaluate(() => {
      const labels = Array.from(document.querySelectorAll('.bar-label, .bar-meta, .kpi-card, .powerbi-card'));
      const clippedElements = [];

      for (const el of labels) {
        const isClipped = el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight;
        const rect = el.getBoundingClientRect();
        if (rect.right > window.innerWidth) {
          clippedElements.push({
            tag: el.tagName,
            class: el.className,
            text: el.innerText.slice(0, 30),
            overflowRight: rect.right - window.innerWidth
          });
        }
      }

      // Check shift distribution labels specifically
      const shiftTexts = Array.from(document.querySelectorAll('.shift-row, .bar-row')).map(r => {
        const meta = r.querySelector('.bar-meta, .bar-count, .bar-label');
        return meta ? meta.innerText.trim() : r.innerText.trim();
      });

      return {
        totalInspected: labels.length,
        clippedElementsCount: clippedElements.length,
        clippedElements,
        shiftTexts
      };
    });
    results.responsiveClipping = clippingCheck;
    console.log('Clipping Check (1024x535):', clippingCheck);

    // Take audit screenshot
    await page.screenshot({ path: 'scripts/testing/analytics_audit_screenshot.png', fullPage: false });
    console.log('Screenshot saved to scripts/testing/analytics_audit_screenshot.png');

  } catch (err) {
    console.error('Audit Error:', err);
    results.errors.push(err.message);
  } finally {
    await browser.close();
    fs.writeFileSync('scripts/testing/analytics_audit_result.json', JSON.stringify(results, null, 2));
    console.log('Audit completed and written to scripts/testing/analytics_audit_result.json');
  }
}

runAudit();
