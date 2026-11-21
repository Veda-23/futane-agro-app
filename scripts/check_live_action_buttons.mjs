import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../frontend/node_modules/playwright');
import http from 'http';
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

async function auditAllTabs() {
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  const tabs = [
    'sales', 'inventory', 'raw-materials', 'vendors', 'employees',
    'machines', 'dispatch', 'transports', 'drivers', 'parties',
    'payments', 'invoices', 'bank', 'expenses', 'salaries', 'production'
  ];

  const report = {};

  for (const tabId of tabs) {
    try {
      const navItem = page.locator(`li[data-tab="${tabId}"]`);
      if (await navItem.count() > 0) {
        await navItem.click();
        await page.waitForTimeout(1200);
      }

      const res = await page.evaluate(() => {
        const thActions = document.querySelector('th.th-actions, th.col-actions, th.table-action-col, th:last-child');
        const tdActions = document.querySelector('td.td-actions, td.col-actions, td.table-actions-cell, td.actions-cell, td.cell-actions, td:last-child');
        const container = tdActions ? tdActions.querySelector('.row-actions-group, .action-btn-group, .row-actions, .table-actions-cell, .action-buttons, .action-buttons-wrap') : null;
        const btns = tdActions ? Array.from(tdActions.querySelectorAll('button')) : [];

        return {
          thText: thActions ? thActions.innerText.trim() : 'NONE',
          thBg: thActions ? window.getComputedStyle(thActions).backgroundImage || window.getComputedStyle(thActions).backgroundColor : 'NONE',
          thColor: thActions ? window.getComputedStyle(thActions).color : 'NONE',
          containerFound: !!container,
          containerDisplay: container ? window.getComputedStyle(container).display : 'NONE',
          containerGap: container ? window.getComputedStyle(container).gap : 'NONE',
          containerJustify: container ? window.getComputedStyle(container).justifyContent : 'NONE',
          btnCount: btns.length,
          btns: btns.map(b => {
            const cs = window.getComputedStyle(b);
            return {
              class: b.className,
              width: cs.width,
              height: cs.height,
              borderRadius: cs.borderRadius,
              bg: cs.backgroundColor,
              color: cs.color
            };
          })
        };
      });

      report[tabId] = res;
      console.log(`[${tabId}] btns: ${res.btnCount}, gap: ${res.containerGap}, thBg: ${res.thBg ? res.thBg.slice(0, 30) : ''}`);
    } catch (e) {
      report[tabId] = { error: e.message };
      console.log(`[${tabId}] Error: ${e.message}`);
    }
  }

  await browser.close();
  console.log('AUDIT REPORT:\n', JSON.stringify(report, null, 2));
}

auditAllTabs().catch(console.error);
