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

async function verify() {
  console.log('Step 1: Logging in...');
  const l1 = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  let auth = l1;
  if (l1.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: l1.username, otp: l1.tempOtp });
  }
  console.log('Auth success. User:', auth.username);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  console.log('Step 2: Initializing session on 4300...');
  await page.goto('http://127.0.0.1:4300');
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  console.log('Step 3: Refreshing page...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  console.log('Step 4: Clicking sidebar Machines tab...');
  await page.waitForSelector('li[data-tab="machines"]', { timeout: 10000 });
  await page.click('li[data-tab="machines"]');
  await page.waitForTimeout(2500);

  // Measure DOM
  const measurements = await page.evaluate(() => {
    const toolbar = document.querySelector('app-machines .table-unified-toolbar') || document.querySelector('.table-unified-toolbar');
    const colsBtnWrap = document.querySelector('app-machines .col-manager-dropdown-wrapper') || document.querySelector('.col-manager-dropdown-wrapper');
    const colsBtn = colsBtnWrap ? colsBtnWrap.querySelector('button') : null;
    const thElements = Array.from(document.querySelectorAll('.enterprise-machines-table thead th'));

    const toolbarRect = toolbar ? toolbar.getBoundingClientRect() : null;
    const colsBtnRect = colsBtnWrap ? colsBtnWrap.getBoundingClientRect() : null;

    let thMetrics = [];
    if (thElements.length > 0) {
      thMetrics = thElements.map(th => {
        const computed = window.getComputedStyle(th);
        return {
          text: th.innerText.trim().replace(/\s+/g, ' '),
          height: th.getBoundingClientRect().height,
          backgroundColor: computed.backgroundColor,
          color: computed.color,
          borderBottom: computed.borderBottom,
          fontSize: computed.fontSize,
          fontWeight: computed.fontWeight
        };
      });
    }

    return {
      toolbarWidth: toolbarRect ? toolbarRect.width : 0,
      toolbarRight: toolbarRect ? toolbarRect.right : 0,
      colsBtnRight: colsBtnRect ? colsBtnRect.right : 0,
      isColsBtnClipped: colsBtnRect && toolbarRect ? colsBtnRect.right > toolbarRect.right : false,
      colsBtnRightMarginInsideToolbar: colsBtnRect && toolbarRect ? toolbarRect.right - colsBtnRect.right : 0,
      thMetrics
    };
  });

  console.log('DOM Measurements (1280px viewport):\n', JSON.stringify(measurements, null, 2));

  // Screenshot
  const destDir = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';
  const screenshotPath = path.join(destDir, 'verified_machines_final_perfect.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log('Screenshot saved to:', screenshotPath);

  await browser.close();
}

verify().catch(console.error);
