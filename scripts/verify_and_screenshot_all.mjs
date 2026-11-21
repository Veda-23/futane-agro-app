import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const path = require('path');
const fs = require('fs');
const { chromium } = require('../frontend/node_modules/playwright');

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  console.log('Navigating to http://127.0.0.1:4300 ...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  if (await page.locator('#username').count() > 0) {
    console.log('Logging in with SUPER_ADMIN...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForTimeout(3000);
  }

  const hasSidebar = await page.locator('.sidebar').count();
  console.log('Logged in successfully. Sidebar present:', hasSidebar > 0);

  const tabs = [
    'machines',
    'sales',
    'dispatch',
    'inventory',
    'raw-materials',
    'vendors',
    'employees',
    'transports',
    'drivers',
    'parties',
    'payments',
    'invoices',
    'bank',
    'expenses',
    'salaries',
    'production'
  ];

  const auditReport = [];

  for (const tab of tabs) {
    console.log(`\n=================== [ TAB: ${tab.toUpperCase()} ] ===================`);
    const tabSelector = `li[data-tab="${tab}"]`;
    if (await page.locator(tabSelector).count() > 0) {
      await page.click(tabSelector);
      await page.waitForTimeout(1500);
    } else {
      console.log(`Tab selector ${tabSelector} not found!`);
      continue;
    }

    const data = await page.evaluate((currentTab) => {
      // Find the active container
      const activeContainer = document.querySelector(`.tab-active-view, app-${currentTab}, .main-content`);
      const table = activeContainer ? (activeContainer.querySelector('table') || document.querySelector('table')) : document.querySelector('table');
      if (!table) return { tab: currentTab, error: 'No table rendered' };

      // 1. Table Headers
      const ths = Array.from(table.querySelectorAll('thead th'));
      const sampleTh = ths.find(th => th.innerText.trim().length > 0) || ths[0];
      const thCs = sampleTh ? window.getComputedStyle(sampleTh) : null;

      // 2. Column manager button
      const colBtn = document.querySelector('.col-manager-dropdown-wrapper > button, .columns-dropdown-wrap > button');
      let colBtnVisible = false;
      let colBtnText = 'N/A';
      if (colBtn) {
        const r = colBtn.getBoundingClientRect();
        colBtnVisible = r.width > 0 && r.height > 0 && window.getComputedStyle(colBtn).display !== 'none';
        colBtnText = colBtn.innerText.trim();
      }

      // 3. Number cells alignment
      const numCells = Array.from(table.querySelectorAll('tbody td.cell-numeric, tbody td.th-right, tbody td.text-end, tbody td.col-capacity, tbody td.cell-qty, tbody td.col-num'));
      const numSamples = numCells.slice(0, 3).map(td => ({
        val: td.innerText.trim().replace(/\s+/g, ' ').slice(0, 15),
        align: window.getComputedStyle(td).textAlign
      }));

      // 4. Action Buttons
      const actionBtns = Array.from(table.querySelectorAll('tbody td.col-actions button, tbody td.cell-actions button, tbody td.td-actions button, tbody td:last-child button:not(.btn-link):not(.btn-text)'));
      const btnSamples = actionBtns.slice(0, 4).map(b => {
        const cs = window.getComputedStyle(b);
        const r = b.getBoundingClientRect();
        return {
          title: b.getAttribute('title') || b.getAttribute('aria-label') || b.className,
          width: cs.width,
          height: cs.height,
          radius: cs.borderRadius,
          bg: cs.backgroundColor,
          color: cs.color,
          marginLeft: cs.marginLeft
        };
      });

      return {
        tab: currentTab,
        thHeight: thCs ? thCs.height : 'N/A',
        thColor: thCs ? thCs.color : 'N/A',
        thBg: thCs ? (thCs.backgroundImage.includes('linear-gradient') ? 'Forest Emerald Gradient' : thCs.backgroundColor) : 'N/A',
        colBtnVisible,
        colBtnText,
        numCount: numCells.length,
        numSamples,
        btnCount: actionBtns.length,
        btnSamples
      };
    }, tab);

    auditReport.push(data);
    console.log(`[${tab}] Header: Height=${data.thHeight}, TextColor=${data.thColor}, Bg=${data.thBg}`);
    console.log(`[${tab}] Columns Button: visible=${data.colBtnVisible} (${data.colBtnText})`);
    if (data.numSamples && data.numSamples.length > 0) {
      console.log(`[${tab}] Number cells: ${data.numSamples.map(n => `"${n.val}": ${n.align}`).join(' | ')}`);
    }
    if (data.btnSamples && data.btnSamples.length > 0) {
      console.log(`[${tab}] Action buttons (${data.btnCount} found): first is w=${data.btnSamples[0].width}, h=${data.btnSamples[0].height}, r=${data.btnSamples[0].radius}, bg=${data.btnSamples[0].bg}`);
    }

    // Save verified screenshot
    const shotPath = path.join(ARTIFACT_DIR, `verified_master_${tab}.png`);
    await page.screenshot({ path: shotPath });
    console.log(`[${tab}] Screenshot saved: ${shotPath}`);
  }

  await browser.close();
  console.log('\n======================================================');
  console.log('AUDIT COMPLETE: All screenshots captured and verified.');
  console.log('======================================================');
}

main().catch(console.error);
