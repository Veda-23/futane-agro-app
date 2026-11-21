const { chromium } = require('../../frontend/node_modules/playwright');
const http = require('http');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({
      hostname: '127.0.0.1',
      port: 8081,
      path: urlPath,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, res => {
      let respData = '';
      res.on('data', c => respData += c);
      res.on('end', () => {
        try { resolve(JSON.parse(respData)); } catch (e) { resolve(respData); }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

const TABS = [
  { id: 'raw-materials', tag: 'app-raw-materials' },
  { id: 'transports', tag: 'app-transports' },
  { id: 'payments', tag: 'app-payments' },
  { id: 'bank', tag: 'app-bank' },
  { id: 'drivers', tag: 'app-drivers' },
  { id: 'sales', tag: 'app-sales' },
  { id: 'dispatch', tag: 'app-dispatch' },
  { id: 'inventory', tag: 'app-inventory' },
  { id: 'machines', tag: 'app-machines' },
  { id: 'vendors', tag: 'app-vendors' },
  { id: 'invoices', tag: 'app-invoices' },
  { id: 'salaries', tag: 'app-salaries' },
  { id: 'expenses', tag: 'app-expenses' },
  { id: 'employees', tag: 'app-employees' },
  { id: 'parties', tag: 'app-party' },
  { id: 'reports', tag: 'app-reports' },
  { id: 'monthly-production', tag: 'app-production' },
  { id: 'production', tag: 'app-production' }
];

async function verifyTabs() {
  console.log('Authenticating SUPER_ADMIN on 8081...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });

  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--disable-gpu', '--no-sandbox']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate(a => {
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token);
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token);
    document.cookie = 'erp_session_cookie=' + a.token + '; path=/; SameSite=Strict';
  }, auth);

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  const results = [];

  for (const t of TABS) {
    console.log(`Testing tab: ${t.id} (${t.tag})...`);
    
    // Switch tab
    await page.evaluate((tabId) => {
      const el = document.querySelector(`li[data-tab="${tabId}"]`);
      if (el) el.click();
    }, t.id);

    await page.waitForTimeout(1500);

    const check = await page.evaluate((tag) => {
      const comp = document.querySelector(tag);
      if (!comp) return { error: `Element ${tag} not found` };

      // Header icon
      const icon = comp.querySelector('.header-icon-box, .page-header-icon');
      const iconCs = icon ? window.getComputedStyle(icon) : null;

      // Primary button
      const primBtn = comp.querySelector('.btn-header-primary, button.btn-header-primary, button.btn-primary');
      const primCs = primBtn ? window.getComputedStyle(primBtn) : null;

      // Table headers
      const ths = Array.from(comp.querySelectorAll('table thead th, .modern-table thead th, .enterprise-table thead th'));
      const thData = ths.map(th => {
        const cs = window.getComputedStyle(th);
        const bg = cs.backgroundImage || cs.backgroundColor;
        const isEmerald = bg.includes('6, 78, 59') || bg.includes('6, 95, 70') || bg.includes('4, 120, 87') || bg.includes('064E3B') || bg.includes('065F46') || bg.includes('047857');
        return {
          text: th.innerText.trim(),
          isEmerald,
          color: cs.color,
          bg: bg.substring(0, 40)
        };
      });

      return {
        hasIconBox: !!icon,
        iconBg: iconCs ? (iconCs.backgroundImage || iconCs.backgroundColor).substring(0, 40) : 'none',
        hasPrimaryBtn: !!primBtn,
        btnText: primBtn ? primBtn.innerText.trim() : 'none',
        btnBg: primCs ? (primCs.backgroundImage || primCs.backgroundColor).substring(0, 40) : 'none',
        totalThs: ths.length,
        nonEmeraldThs: thData.filter(d => !d.isEmerald).length,
        thData
      };
    }, t.tag);

    console.log(`[RESULT] ${t.id}: IconBox: ${check.hasIconBox} | PrimBtn: ${check.btnText} | Total THs: ${check.totalThs} | Non-Emerald: ${check.nonEmeraldThs}`);
    if (check.nonEmeraldThs > 0) {
      console.log('   Non-emerald headers:', check.thData.filter(d => !d.isEmerald));
    }

    results.push({ tab: t.id, check });

    // Save screenshot
    const sPath = path.join(ARTIFACT_DIR, `verified_${t.id}_parity.png`);
    await page.screenshot({ path: sPath, fullPage: false });
  }

  await browser.close();
  console.log('Verification finished cleanly!');
}

verifyTabs().catch(console.error);
