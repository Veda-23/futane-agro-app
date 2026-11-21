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

const TABS = ['invoices', 'salaries', 'audit-logs', 'billinghub'];

async function verifyFixedTabs() {
  console.log('Authenticating with backend...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Login successful:', auth.username);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate((a) => {
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  const outDir = 'C:/Users/Vedant/.gemini/antigravity/brain/44d60365-f276-4857-be61-439f25b45663/all_tabs_audit';
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  let allPassed = true;

  for (const tab of TABS) {
    console.log(`\n--- Testing ${tab} ---`);
    await page.evaluate((tabId) => {
      const btn = document.querySelector(`[data-tab="${tabId}"]`);
      if (btn) btn.click();
    }, tab);
    await page.waitForTimeout(1000);

    const audit = await page.evaluate(() => {
      const allThs = Array.from(document.querySelectorAll('table thead th')).filter(th => {
        return th.offsetParent !== null && th.getBoundingClientRect().height > 0;
      });
      return allThs.map(th => {
        const s = window.getComputedStyle(th);
        return {
          text: th.innerText.trim(),
          height: s.height,
          color: s.color,
          bgImage: s.backgroundImage,
          bgColor: s.backgroundColor
        };
      });
    });

    console.log(`Found ${audit.length} visible headers on ${tab}:`);
    for (const h of audit) {
      const isGreen = h.color === 'rgb(6, 78, 59)';
      const hasGrad = h.bgImage.includes('gradient') || h.bgColor === 'rgb(236, 253, 245)';
      const hVal = parseFloat(h.height);
      const isHeightOk = hVal >= 38 && hVal <= 46;
      const ok = isGreen && hasGrad && isHeightOk;
      if (!ok) {
        allPassed = false;
        console.log(`  ❌ "${h.text}": height=${h.height}, color=${h.color}, bg=${h.bgImage.substring(0, 30)}...`);
      } else {
        console.log(`  ✅ "${h.text}": height=${h.height}, color=${h.color}`);
      }
    }

    await page.screenshot({ path: path.join(outDir, `${tab}_verified_header.png`) });
  }

  await browser.close();
  console.log(`\nOverall result for 4 tabs: ${allPassed ? 'ALL PASSED ✅' : 'FAILURES REMAIN ❌'}`);
  process.exit(allPassed ? 0 : 1);
}

verifyFixedTabs().catch(console.error);
