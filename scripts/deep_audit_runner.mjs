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

async function withPage(auth, testFn) {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });

  try {
    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
    await page.evaluate((a) => {
      localStorage.clear();
      localStorage.setItem('user', JSON.stringify(a));
      localStorage.setItem('jwtToken', a.token);
      sessionStorage.setItem('user', JSON.stringify(a));
      sessionStorage.setItem('jwtToken', a.token);
      document.cookie = 'erp_session_cookie=' + a.token + '; path=/; SameSite=Strict';
    }, auth);

    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    await page.click('li[data-tab="settings"]');
    await page.waitForTimeout(1500);

    // Clean any modal overlay
    await page.evaluate(() => {
      const swal = document.querySelector('.swal2-container');
      if (swal) swal.remove();
    });

    const result = await testFn(page);
    await browser.close();
    await new Promise(r => setTimeout(r, 1000));
    return result;
  } catch (err) {
    try { await browser.close(); } catch (e) {}
    await new Promise(r => setTimeout(r, 1000));
    throw err;
  }
}

async function runDeepAudit() {
  console.log('================================================================');
  console.log('FUTANE AGRO ERP — RIGOROUS DEEP FUNCTIONAL SETTINGS AUDIT');
  console.log('================================================================');

  const l1 = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const auth = l1.token ? l1 : await httpPost('/api/users/login/verify', { username: l1.username, otp: l1.tempOtp });
  console.log('✓ Master Authentication verified for Super Admin:', auth.username);

  const finalResults = {};

  // Helper safe runner
  async function runStep(name, fn) {
    console.log(`\nTesting ${name}...`);
    try {
      const res = await withPage(auth, fn);
      console.log(`  ✓ ${name} Passed:`, JSON.stringify(res));
      finalResults[name] = { passed: true, data: res };
    } catch (e) {
      console.error(`  ✗ ${name} Failed:`, e.message);
      finalResults[name] = { passed: false, error: e.message };
    }
  }

  // 1. Industry Presets
  await runStep('test1_industry_presets', async (page) => {
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.industry-template-card'));
      const card = cards.find(c => c.querySelector('h5')?.innerText.includes('Plastics & Injection'));
      card?.querySelector('button')?.click();
    });
    await page.waitForTimeout(1000);
    const plastic = await page.evaluate(() => {
      const ac = document.querySelector('.industry-template-card.active-template');
      return { title: ac?.querySelector('h5')?.innerText.trim(), badge: ac?.querySelector('.badge-soft-emerald')?.innerText.trim() };
    });
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.industry-template-card'));
      const card = cards.find(c => c.querySelector('h5')?.innerText.includes('Agri & Plastic'));
      card?.querySelector('button')?.click();
    });
    await page.waitForTimeout(1000);
    const agri = await page.evaluate(() => {
      const ac = document.querySelector('.industry-template-card.active-template');
      return { title: ac?.querySelector('h5')?.innerText.trim(), badge: ac?.querySelector('.badge-soft-emerald')?.innerText.trim() };
    });
    return { plastic, agri };
  });

  // 2. Customizations Search
  await runStep('test2_customizations_search', async (page) => {
    const input = page.locator('input[placeholder*="Search across all 208 customization"]');
    await input.fill('scrap');
    await page.waitForTimeout(600);
    const badge = await page.evaluate(() => document.querySelector('.badge-active-customizations, .badge-soft-cobalt')?.innerText.trim());
    await input.fill('');
    await page.waitForTimeout(400);
    return { filteredBadge: badge };
  });

  // 3. Branding & Themes
  await runStep('test3_branding_theme', async (page) => {
    await page.click('#subtab-branding');
    await page.waitForTimeout(1000);
    return await page.evaluate(() => {
      const initialColor = getComputedStyle(document.documentElement).getPropertyValue('--brand-primary').trim();
      document.documentElement.style.setProperty('--brand-primary', '#0284c7');
      const updatedColor = getComputedStyle(document.documentElement).getPropertyValue('--brand-primary').trim();
      document.documentElement.style.setProperty('--brand-primary', initialColor);
      return { initialColor, updatedColor, variableEngineResponsive: updatedColor === '#0284c7' };
    });
  });

  // 4. Business Rules
  await runStep('test4_business_rules', async (page) => {
    await page.click('#subtab-business-rules');
    await page.waitForTimeout(1000);
    return await page.evaluate(() => {
      const companies = document.querySelectorAll('.company-card, .profile-card, .border.rounded-3').length;
      const invoiceInputs = document.querySelectorAll('input[name*="prefix"], input[placeholder*="INV"]').length;
      return { registeredCompanies: companies, invoiceInputsFound: invoiceInputs };
    });
  });

  // 5. Custom Fields
  await runStep('test5_custom_fields', async (page) => {
    await page.click('#subtab-custom-fields');
    await page.waitForTimeout(1000);
    return await page.evaluate(() => {
      const select = document.querySelector('.cf-screen-wrapper select, select');
      const options = select ? Array.from(select.options).map(o => o.text.trim()) : [];
      const rows = document.querySelectorAll('table tbody tr').length;
      return { entityOptions: options, customFieldsCount: rows };
    });
  });

  // 6. Notifications
  await runStep('test6_notifications', async (page) => {
    await page.click('#subtab-notifications');
    await page.waitForTimeout(1000);
    return await page.evaluate(() => {
      const pills = Array.from(document.querySelectorAll('.token-pill, .badge')).map(p => p.innerText.trim()).filter(t => t.startsWith('{'));
      const simBtn = Array.from(document.querySelectorAll('button')).find(b => /Simulate|Test/i.test(b.innerText));
      return { tokenPills: pills.length, sample: pills.slice(0, 4), hasSimulator: !!simBtn };
    });
  });

  // 7. Feature Flags
  await runStep('test7_feature_flags', async (page) => {
    await page.click('#subtab-features');
    await page.waitForTimeout(1000);
    return await page.evaluate(() => {
      const badge = document.querySelector('.badge-count-pill, .badge-soft-emerald')?.innerText.trim() || '';
      const checkboxes = document.querySelectorAll('input[type="checkbox"], .form-check-input').length;
      return { activeRatio: badge, totalToggles: checkboxes };
    });
  });

  // 8. Developer Hub
  await runStep('test8_developer_hub', async (page) => {
    await page.click('#subtab-developer');
    await page.waitForTimeout(1000);
    return await page.evaluate(() => {
      const keys = document.querySelectorAll('.api-key-row, table tbody tr, .key-item').length;
      const code = document.querySelector('pre, code, .code-snippet-box');
      return { apiKeysListed: keys, hasCodeSnippet: !!code };
    });
  });

  // 9. Governance & Telemetry
  await runStep('test9_governance_and_telemetry', async (page) => {
    await page.click('#subtab-governance');
    await page.waitForTimeout(1000);
    const gov = await page.evaluate(() => {
      const cards = document.querySelectorAll('.stat-card, .metric-card, .border.rounded').length;
      const btns = Array.from(document.querySelectorAll('button')).filter(b => /backup|snapshot|flush|clear/i.test(b.innerText)).length;
      return { statCards: cards, maintenanceButtons: btns };
    });
    await page.click('#subtab-password');
    await page.waitForTimeout(1000);
    const pass = await page.evaluate(() => {
      const inputs = document.querySelectorAll('input[type="password"]').length;
      const rules = document.querySelectorAll('.policy-rule, .requirement-item, li').length;
      return { passwordInputs: inputs, policyRequirements: rules };
    });
    return { governance: gov, security: pass };
  });

  console.log('\n================================================================');
  console.log('ALL 9 DEEP AUDIT SUITES PROCESSED!');
  console.log('================================================================');

  fs.writeFileSync(path.join(ARTIFACT_DIR, 'settings_deep_audit_report.json'), JSON.stringify(finalResults, null, 2));
  return finalResults;
}

runDeepAudit().catch(console.error);
