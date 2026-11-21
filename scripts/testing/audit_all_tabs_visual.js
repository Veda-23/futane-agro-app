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
  'dashboard',
  'production',
  'monthly-production',
  'inventory',
  'machines',
  'raw-materials',
  'vendors',
  'sales',
  'dispatch',
  'transports',
  'drivers',
  'parties',
  'payments',
  'invoices',
  'billinghub',
  'bank',
  'expenses',
  'salaries',
  'employees',
  'reports',
  'analytics',
  'audit-logs',
  'settings'
];

async function runAudit() {
  console.log('Authenticating with backend on 8081...');
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  console.log('Auth success:', auth.username);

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

  await page.goto('http://127.0.0.1:4300/dashboard', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const auditReport = [];

  for (const tabId of TABS) {
    console.log(`\n--- Auditing Tab: ${tabId} ---`);
    await page.evaluate((tid) => {
      const el = document.querySelector(`li[data-tab="${tid}"]`);
      if (el) el.click();
    }, tabId);

    await page.waitForTimeout(1200);

    const data = await page.evaluate((tid) => {
      // Find the tab's active view container
      const activeEl = document.querySelector(`.tab-active-view, app-${tid}, app-${tid.replace('-', '')}`);
      const scope = activeEl || document;

      // Header icon box
      const iconBox = scope.querySelector('.header-icon-box, .icon-box');
      let iconBoxStyle = null;
      if (iconBox) {
        const cs = window.getComputedStyle(iconBox);
        iconBoxStyle = {
          bg: cs.backgroundImage || cs.backgroundColor,
          color: cs.color,
          width: cs.width,
          height: cs.height,
          borderRadius: cs.borderRadius
        };
      }

      // Title & count pill
      const titleEl = scope.querySelector('.header-main-title, .title-with-badge h1, h1');
      const countPill = scope.querySelector('.header-count-pill, .badge-pill, .title-with-badge span');

      // Primary button
      const primaryBtn = scope.querySelector('.btn-header-primary, .btn-primary.btn-header-action, button.btn-primary');
      let primaryBtnStyle = null;
      if (primaryBtn) {
        const cs = window.getComputedStyle(primaryBtn);
        primaryBtnStyle = {
          text: primaryBtn.innerText.trim(),
          bg: cs.backgroundImage || cs.backgroundColor,
          color: cs.color
        };
      }

      // Formula badge
      const formulaBadge = scope.querySelector('.header-formula-badge, .formula-badge');

      // KPI cards
      const kpis = Array.from(scope.querySelectorAll('.kpi-card, .raw-kpi-card, .stat-card, .erp-kpi-card, .analytics-stat-card, .telemetry-card'));

      // Subnav tabs
      const subtabs = Array.from(scope.querySelectorAll('.subnav-tab-btn, .subnav-pill, .filter-tab-pill, .nav-pill'));

      // Table headers
      const ths = Array.from(scope.querySelectorAll('table thead th, .modern-table thead th, .enterprise-table thead th'));
      let nonEmeraldThs = 0;
      let thInfo = [];
      ths.forEach(th => {
        const cs = window.getComputedStyle(th);
        const bg = cs.backgroundImage || cs.backgroundColor;
        const color = cs.color;
        // check if bg has emerald or dark green
        const isEmerald = bg.includes('6, 78, 59') || bg.includes('6, 95, 70') || bg.includes('4, 120, 87') || bg.includes('064e3b') || bg.includes('065f46') || bg.includes('047857');
        if (!isEmerald) nonEmeraldThs++;
        thInfo.push({
          text: th.innerText.trim().substring(0, 20),
          bg: bg.substring(0, 35),
          isEmerald
        });
      });

      return {
        tabId: tid,
        hasIconBox: !!iconBox,
        iconBoxEmerald: iconBoxStyle && (iconBoxStyle.bg.includes('6, 95, 70') || iconBoxStyle.bg.includes('4, 120, 87') || iconBoxStyle.bg.includes('065F46')),
        iconBoxStyle,
        title: titleEl ? titleEl.innerText.trim() : 'NONE',
        countPill: countPill ? countPill.innerText.trim() : 'NONE',
        primaryBtn: primaryBtnStyle,
        hasFormula: !!formulaBadge,
        formulaText: formulaBadge ? formulaBadge.innerText.trim() : null,
        kpiCount: kpis.length,
        subtabCount: subtabs.length,
        totalThs: ths.length,
        nonEmeraldThs,
        thInfo: thInfo.slice(0, 6)
      };
    }, tabId);

    auditReport.push(data);
    console.log(`Tab: ${tabId} | IconBox: ${data.hasIconBox} (Emerald: ${data.iconBoxEmerald}) | PrimBtn: ${data.primaryBtn ? data.primaryBtn.text : 'NONE'} | KPIs: ${data.kpiCount} | THs: ${data.totalThs} (NonEmerald: ${data.nonEmeraldThs})`);

    // Capture screenshot of each tab
    const screenshotPath = path.join(ARTIFACT_DIR, `tab_audit_${tabId}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: false });
  }

  fs.writeFileSync(path.join(ARTIFACT_DIR, 'comprehensive_23_tabs_audit.json'), JSON.stringify(auditReport, null, 2));
  console.log('\nAudit complete! Report saved.');
  await browser.close();
}

runAudit().catch(console.error);
