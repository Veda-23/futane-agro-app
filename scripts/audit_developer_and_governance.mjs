import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../frontend/node_modules/playwright');
const http = require('http');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request('http://127.0.0.1:4300' + urlPath, {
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

async function captureTab(st) {
  console.log(`\n================================================================`);
  console.log(`Capturing Sub-Tab [${st.num}/11]: ${st.name} (#${st.id})`);
  console.log(`================================================================`);

  const l1 = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const auth = l1.token ? l1 : await httpPost('/api/users/login/verify', { username: l1.username, otp: l1.tempOtp });

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });

  await page.goto('http://127.0.0.1:4300');
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token);
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token);
    document.cookie = 'erp_session_cookie=' + a.token + '; path=/; SameSite=Strict';
  }, auth);

  await page.goto('http://127.0.0.1:4300');
  await page.waitForTimeout(2000);

  await page.click('li[data-tab="settings"]');
  await page.waitForTimeout(2000);

  // Clean modals
  await page.evaluate(() => {
    const swal = document.querySelector('.swal2-container');
    if (swal) swal.remove();
  });

  const tabLoc = page.locator(`#${st.id}`);
  await tabLoc.scrollIntoViewIfNeeded();
  await tabLoc.click();
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    const swal = document.querySelector('.swal2-container');
    if (swal) swal.remove();
  });

  const inspection = await page.evaluate((tabKey) => {
    const activeBtn = document.querySelector('.settings-nav-pill.active');
    const activeBtnText = activeBtn ? activeBtn.innerText.trim().replace(/\s+/g, ' ') : 'NONE';
    const inputs = document.querySelectorAll('input, select, textarea').length;
    const buttons = document.querySelectorAll('button').length;
    const tables = document.querySelectorAll('table').length;

    let details = {};
    if (tabKey === 'developer') {
      const apiKeys = document.querySelectorAll('.api-key-row, table tbody tr, .key-item').length;
      const webhooks = document.querySelectorAll('.webhook-item, .webhook-card, .endpoint-card').length;
      const codeSnippet = document.querySelector('pre, code, .code-snippet-box');
      details = {
        apiKeysCount: apiKeys,
        webhooksConfigured: webhooks,
        hasInteractiveDocs: !!codeSnippet
      };
    } else if (tabKey === 'governance') {
      const telemetryHud = document.querySelector('.hud-telemetry-strip, .governance-telemetry-card, .stat-card');
      const backupButtons = Array.from(document.querySelectorAll('button')).filter(b => /backup|snapshot|flush|clear|audit/i.test(b.innerText)).length;
      details = {
        hasLiveTelemetryHUD: !!telemetryHud,
        maintenanceActionsCount: backupButtons
      };
    }

    return { activeBtnText, inputs, buttons, tables, details };
  }, st.key);

  console.log(`  • Active: "${inspection.activeBtnText}" | Controls: ${inspection.inputs} Inputs, ${inspection.buttons} Buttons, ${inspection.tables} Tables`);
  console.log(`  • Details:`, JSON.stringify(inspection.details));

  const shotFile = `settings_subtab_${String(st.num).padStart(2, '0')}_${st.key}.png`;
  const shotPath = path.join(ARTIFACT_DIR, shotFile);
  await page.screenshot({ path: shotPath });
  console.log(`  ✓ Saved: ${shotFile}`);

  await browser.close();
  return { ...st, ...inspection, shotFile };
}

async function main() {
  const tabs = [
    { num: 9, id: 'subtab-developer', key: 'developer', name: 'Developer Hub, API Keys & Webhooks' },
    { num: 10, id: 'subtab-governance', key: 'governance', name: 'System Telemetry, Cache & Backups' }
  ];

  for (const t of tabs) {
    try {
      await captureTab(t);
      await new Promise(r => setTimeout(r, 2000));
    } catch (e) {
      console.error(`Error on ${t.key}:`, e.message);
    }
  }
  console.log('Finished 9 & 10!');
}

main().catch(console.error);
