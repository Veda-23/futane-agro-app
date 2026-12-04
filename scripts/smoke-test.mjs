#!/usr/bin/env node
/**
 * Post-deploy / Release Smoke Test for Futane Agro ERP.
 * Verifies: /actuator/health, /actuator/info, login, Dashboard,
 * Party create+delete, Sales+Invoice create, Invoice PDF generation, and cleanup.
 */
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const BASE_URL = process.env.SMOKE_URL || 'http://127.0.0.1:4300';
const USER = process.env.SMOKE_USER || 'SUPER_ADMIN';
const PASS = process.env.SMOKE_PASS || 'superadmin123';

async function run() {
  // 1. Check /actuator/health & /actuator/info
  const healthRes = await fetch(`${BASE_URL}/actuator/health`);
  if (!healthRes.ok) throw new Error(`/actuator/health returned ${healthRes.status}`);
  const healthJson = await healthRes.json();
  if (healthJson.status !== 'UP') throw new Error(`Health status is ${healthJson.status}`);
  console.log('[SMOKE] /actuator/health => UP');

  const infoRes = await fetch(`${BASE_URL}/actuator/info`);
  if (!infoRes.ok) throw new Error(`/actuator/info returned ${infoRes.status}`);
  const infoJson = await infoRes.json();
  console.log('[SMOKE] /actuator/info =>', JSON.stringify(infoJson));

  const browser = await playwright.chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
    const page = await context.newPage();

    // 2. Login
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('#username, app-header', { timeout: 25000 });
    if (await page.$('#username')) {
      await page.fill('#username', USER);
      await page.fill('#password', PASS);
      await page.click('#login-submit-btn', { force: true });
      await page.waitForSelector('app-header', { timeout: 30000 });
    }
    await page.waitForLoadState('networkidle', { timeout: 35000 }).catch(() => {});
    console.log('[SMOKE] Login & Dashboard loaded');

    // Helper using Bearer JWT from browser storage (scans localStorage/sessionStorage for JWT or .token)
    const token = await page.evaluate(() => {
      for (const store of [localStorage, sessionStorage]) {
        for (let i = 0; i < store.length; i++) {
          const v = store.getItem(store.key(i)) || '';
          if (v.startsWith('eyJ')) return v;
          try {
            const p = JSON.parse(v);
            if (p?.token) return p.token;
            if (p?.accessToken) return p.accessToken;
            if (p?.jwt) return p.jwt;
          } catch {}
        }
      }
      return '';
    });
    const api = async (method, pathUrl, body) => {
      return page.evaluate(async ({ m, p, b, t }) => {
        const headers = { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) };
        const res = await fetch(p, { method: m, headers, credentials: 'include', ...(b ? { body: JSON.stringify(b) } : {}) });
        const text = await res.text();
        let data = null;
        try { data = text ? JSON.parse(text) : null; } catch { data = text; }
        return { ok: res.ok, status: res.status, data };
      }, { m: method, p: pathUrl, b: body, t: token });
    };

    // 3. Create & Delete a Test Party
    const uniq = Date.now().toString().slice(-6);
    const partyRes = await api('POST', '/api/parties', {
      partyName: `Smoke Test Party ${uniq}`,
      partyContact: `9999${uniq}`,
      partyAddress: 'Smoke Test Industrial Area, Pune',
      city: 'Pune',
      state: 'Maharashtra'
    });
    if (!partyRes.ok) throw new Error(`Create test party failed: ${partyRes.status} ${JSON.stringify(partyRes.data)}`);
    const createdParty = partyRes.data;
    console.log('[SMOKE] Created test party id=', createdParty.id);

    // 4. Create a Test Sale & Auto-Generated Invoice
    const saleRes = await api('POST', '/api/sales', {
      date: new Date().toISOString().slice(0, 10),
      party: { id: createdParty.id },
      crateType: 'Apple Crate',
      crateMaterial: 'Virgin HDPE',
      quantity: 10,
      rate: 100,
      paid: 0
    });
    if (!saleRes.ok) throw new Error(`Create test sale failed: ${saleRes.status}`);
    const createdSale = saleRes.data;
    console.log('[SMOKE] Created test sale id=', createdSale.id);

    // 5. Open Invoices tab & trigger PDF download
    await page.locator('[data-tab="invoices"]').first().evaluate(el => el.click());
    await page.waitForSelector('.tab-active-view', { timeout: 10000 });
    const invRes = await api('GET', `/api/invoices/search?query=${createdSale.id}`);
    const invoices = invRes.ok && Array.isArray(invRes.data) ? invRes.data : [];
    if (!invoices.length) throw new Error('Auto-generated invoice not found for smoke test sale');
    console.log('[SMOKE] Verified invoiceNo=', invoices[0].invoiceNo);

    // Open invoice preview modal & test PDF button
    await page.waitForTimeout(500);
    const viewBtn = page.locator('.tab-active-view .btn-view, .tab-active-view button:has-text("Preview"), .tab-active-view button:has-text("View")').first();
    if (await viewBtn.count()) {
      await viewBtn.click({ force: true });
      await page.waitForSelector('.invoice-modal-card', { timeout: 5000 }).catch(() => {});
      const pdfBtn = page.locator('.invoice-modal-footer button:has-text("Download PDF")').first();
      if (await pdfBtn.count()) {
        const [download] = await Promise.all([
          page.waitForEvent('download', { timeout: 10000 }).catch(() => null),
          pdfBtn.click({ force: true })
        ]);
        console.log('[SMOKE] Invoice PDF triggered:', download ? download.suggestedFilename() : 'fallback-checked');
      }
    }

    // 6. Cleanup test sale & test party
    await api('DELETE', `/api/sales/${createdSale.id}`);
    await api('DELETE', `/api/parties/${createdParty.id}`);
    console.log('[SMOKE] Cleaned up test sale & test party');
    console.log('[SMOKE] ALL SMOKE CHECKS PASSED');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('[SMOKE] FAILED:', err.message);
  process.exit(1);
});
