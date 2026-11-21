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

async function runAudit() {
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

  const tabs = ['machines', 'sales', 'dispatch', 'inventory', 'vendors', 'employees'];
  const auditResults = {};

  for (const tabId of tabs) {
    console.log(`\n--- Inspecting [${tabId}] ---`);
    const navItem = page.locator(`li[data-tab="${tabId}"]`);
    if (await navItem.count() > 0) {
      await navItem.click();
      await page.waitForTimeout(1500);
    }

    const info = await page.evaluate(() => {
      const ths = Array.from(document.querySelectorAll('table thead th'));
      const thFirst = ths[0];
      const thLast = ths[ths.length - 1];
      const numTds = Array.from(document.querySelectorAll('table tbody td.cell-numeric, table tbody td.th-right, table tbody td.text-end, table tbody td.col-capacity, table tbody td.cell-qty'));
      const actionBtns = Array.from(document.querySelectorAll('table tbody td.col-actions button, table tbody td.cell-actions button, table tbody td.td-actions button, table tbody td:last-child button:not(.btn-link):not(.btn-text)'));
      const colBtn = document.querySelector('.col-manager-dropdown-wrapper > button, .columns-dropdown-wrap > button');

      const btnStyles = actionBtns.slice(0, 5).map(b => {
        const cs = window.getComputedStyle(b);
        const rect = b.getBoundingClientRect();
        return {
          class: b.className,
          w: cs.width,
          h: cs.height,
          radius: cs.borderRadius,
          bg: cs.backgroundColor,
          color: cs.color,
          rectW: Math.round(rect.width),
          rectH: Math.round(rect.height),
          marginLeft: cs.marginLeft
        };
      });

      const numStyles = numTds.slice(0, 5).map(td => {
        const cs = window.getComputedStyle(td);
        return {
          text: td.innerText.trim().slice(0, 20),
          align: cs.textAlign
        };
      });

      return {
        thCount: ths.length,
        thHeight: thFirst ? window.getComputedStyle(thFirst).height : 'NONE',
        thBg: thLast ? (window.getComputedStyle(thLast).backgroundImage || window.getComputedStyle(thLast).backgroundColor) : 'NONE',
        thColor: thLast ? window.getComputedStyle(thLast).color : 'NONE',
        colBtnVisible: colBtn ? (window.getComputedStyle(colBtn).display !== 'none' && colBtn.getBoundingClientRect().width > 0) : false,
        colBtnText: colBtn ? colBtn.innerText.trim() : 'NONE',
        actionBtnCount: actionBtns.length,
        buttons: btnStyles,
        numbers: numStyles
      };
    });

    auditResults[tabId] = info;
    console.log(`[${tabId}] Header Height: ${info.thHeight}, Header Color: ${info.thColor}, ColBtn: ${info.colBtnVisible} (${info.colBtnText})`);
    console.log(`[${tabId}] Action Buttons measured: ${info.buttons.length}, First Button: w=${info.buttons[0]?.w}, h=${info.buttons[0]?.h}, r=${info.buttons[0]?.radius}, bg=${info.buttons[0]?.bg}`);
    if (info.numbers.length > 0) {
      console.log(`[${tabId}] Numeric alignments: ${info.numbers.map(n => `"${n.text}": ${n.align}`).join(' | ')}`);
    }

    // Capture screenshot
    const screenshotPath = path.join(ARTIFACT_DIR, `live_applied_${tabId}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`[${tabId}] Saved screenshot to: ${screenshotPath}`);
  }

  await browser.close();
  return auditResults;
}

runAudit().then(res => {
  console.log('\nFINAL AUDIT SUCCESSFUL!');
}).catch(console.error);
