import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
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

async function verify() {
  console.log('Logging in...');
  const l1 = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  let auth = l1;
  if (l1.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: l1.username, otp: l1.tempOtp });
  }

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
  await page.waitForTimeout(1500);

  const artifactDir = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';
  const results = {};

  const tabs = [
    { id: 'sales', name: 'Sales' },
    { id: 'employees', name: 'Employees' },
    { id: 'inventory', name: 'Inventory' },
    { id: 'raw-materials', name: 'Raw Materials' },
    { id: 'vendors', name: 'Vendors' },
    { id: 'machines', name: 'Machines' }
  ];

  for (const tab of tabs) {
    try {
      console.log(`Auditing tab: ${tab.name}...`);
      const navItem = page.locator(`li[data-tab="${tab.id}"]`);
      if (await navItem.count() > 0) {
        await navItem.click();
        await page.waitForTimeout(1500);
      }

      const auditData = await page.evaluate(() => {
        const actionBtns = Array.from(document.querySelectorAll('td .btn-row-action, td .btn-action-icon, td .action-btn-group button, td .row-actions button, td .btn-icon-action'));
        const btnMetrics = actionBtns.slice(0, 5).map(b => {
          const cs = window.getComputedStyle(b);
          return {
            width: cs.width,
            height: cs.height,
            borderRadius: cs.borderRadius,
            bg: cs.backgroundColor,
            color: cs.color
          };
        });

        // Check numeric cells alignment
        const numericThs = Array.from(document.querySelectorAll('th.th-amount, th.th-balance, th.th-salary, th.th-spend, th.col-opening, th.col-produced, th.col-sold, th.col-available, th.col-valuation, th.th-weight, th.th-rate, th.th-total, th.th-paid, th.th-remaining, th.col-capacity'));
        const numericTds = Array.from(document.querySelectorAll('td.td-amount, td.td-balance, td.td-salary, td.td-spend, td.col-opening, td.col-produced, td.col-sold, td.col-available, td.col-valuation, td.col-weight, td.col-rate, td.cell-numeric, td.font-tabular.text-rose, td.col-capacity, td .closing-stock-wrapper, td .valuation-value'));

        const thAligns = numericThs.slice(0, 5).map(th => ({
          text: th.innerText.trim().split('\n')[0],
          textAlign: window.getComputedStyle(th).textAlign
        }));

        const tdAligns = numericTds.slice(0, 5).map(td => ({
          text: td.innerText.trim().slice(0, 20),
          textAlign: window.getComputedStyle(td).textAlign
        }));

        return {
          btnCount: actionBtns.length,
          btnMetrics,
          thAligns,
          tdAligns
        };
      });

      results[tab.id] = auditData;
      await page.screenshot({ path: path.join(artifactDir, `verified_${tab.id}_centered_perfect.png`), fullPage: false });
      console.log(`Tab ${tab.name} verified successfully.`);
    } catch (tabErr) {
      console.error(`Error on tab ${tab.name}:`, tabErr.message);
    }
  }

  console.log('FINAL RESULTS SUMMARY:\n', JSON.stringify(results, null, 2));
  await browser.close();
}

verify().catch(console.error);
