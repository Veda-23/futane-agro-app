import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../frontend/node_modules/playwright');
import http from 'http';
import path from 'path';

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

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
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

async function main() {
  const l1 = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const auth = await httpPost('/api/users/login/verify', { username: l1.username, otp: l1.tempOtp });
  console.log('Real Auth acquired for user:', auth.username);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300');
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token);
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token);
    document.cookie = `erp_session_cookie=${a.token}; path=/; SameSite=Strict`;
  }, auth);

  await page.goto('http://127.0.0.1:4300');
  await page.waitForTimeout(2000);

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
    'payments',
    'invoices',
    'expenses',
    'bank'
  ];

  const results = {};

  for (const tab of tabs) {
    console.log(`\n=== NAVIGATING TO TAB: [${tab}] ===`);
    const selector = `li[data-tab="${tab}"]`;
    const count = await page.locator(selector).count();
    if (count > 0) {
      await page.click(selector);
      await page.waitForTimeout(1500);
    } else {
      console.log(`Selector ${selector} not found!`);
      continue;
    }

    const metrics = await page.evaluate((tabName) => {
      const activeContainer = document.querySelector(`.tab-active-view, app-${tabName}, .main-content`);
      const table = activeContainer ? activeContainer.querySelector('table') : document.querySelector('table');
      if (!table) return { error: 'No table found' };

      const ths = Array.from(table.querySelectorAll('thead th'));
      const sampleTh = ths[ths.length - 1] || ths[0];
      const thStyle = sampleTh ? window.getComputedStyle(sampleTh) : null;

      const numCells = Array.from(table.querySelectorAll('tbody td.cell-numeric, tbody td.th-right, tbody td.text-end, tbody td.col-capacity, tbody td.cell-qty, tbody td.col-num'));
      const numAligns = numCells.slice(0, 4).map(td => ({
        val: td.innerText.trim().slice(0, 15),
        align: window.getComputedStyle(td).textAlign
      }));

      const actionBtns = Array.from(table.querySelectorAll('tbody td.col-actions button, tbody td.cell-actions button, tbody td.td-actions button, tbody td:last-child button:not(.btn-link):not(.btn-text)'));
      const btnInfo = actionBtns.slice(0, 5).map(b => {
        const cs = window.getComputedStyle(b);
        const rect = b.getBoundingClientRect();
        return {
          class: b.className.split(' ').slice(0, 3).join(' '),
          w: cs.width,
          h: cs.height,
          radius: cs.borderRadius,
          bg: cs.backgroundColor,
          color: cs.color,
          rectW: Math.round(rect.width),
          rectH: Math.round(rect.height)
        };
      });

      const colBtn = activeContainer ? activeContainer.querySelector('.col-manager-dropdown-wrapper > button, .columns-dropdown-wrap > button') : document.querySelector('.col-manager-dropdown-wrapper > button');
      let colBtnVisible = false;
      let colBtnText = 'NONE';
      if (colBtn) {
        const rect = colBtn.getBoundingClientRect();
        colBtnVisible = rect.width > 0 && rect.height > 0 && window.getComputedStyle(colBtn).display !== 'none';
        colBtnText = colBtn.innerText.trim();
      }

      return {
        thCount: ths.length,
        thHeight: thStyle ? thStyle.height : 'NONE',
        thBg: thStyle ? thStyle.backgroundImage || thStyle.backgroundColor : 'NONE',
        thColor: thStyle ? thStyle.color : 'NONE',
        colBtnVisible,
        colBtnText,
        actionBtnCount: actionBtns.length,
        buttons: btnInfo,
        numbers: numAligns
      };
    }, tab);

    results[tab] = metrics;
    console.log(`[${tab}] Header Height: ${metrics.thHeight}, Color: ${metrics.thColor}, Bg: ${metrics.thBg ? metrics.thBg.slice(0, 35) : ''}`);
    console.log(`[${tab}] Columns button: visible=${metrics.colBtnVisible} (${metrics.colBtnText})`);
    console.log(`[${tab}] Action buttons count: ${metrics.actionBtnCount}`);
    if (metrics.buttons && metrics.buttons.length > 0) {
      console.log(`[${tab}] Action button sample: w=${metrics.buttons[0].w}, h=${metrics.buttons[0].h}, radius=${metrics.buttons[0].radius}, bg=${metrics.buttons[0].bg}`);
    }
    if (metrics.numbers && metrics.numbers.length > 0) {
      console.log(`[${tab}] Numbers centered: ${metrics.numbers.map(n => `"${n.val}": ${n.align}`).join(' | ')}`);
    }

    const shotPath = path.join(ARTIFACT_DIR, `verified_live_${tab}.png`);
    await page.screenshot({ path: shotPath });
    console.log(`[${tab}] Saved screenshot: ${shotPath}`);
  }

  await browser.close();
  console.log('\n=== ALL TABS INSPECTED AND SCREENSHOTS CAPTURED SUCCESSFULLY ===');
}

main().catch(console.error);
