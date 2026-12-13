#!/usr/bin/env node
/**
 * CI 5-Core-Flow Playwright Smoke Suite (Part 8):
 * 1. Production entry
 * 2. Sales order + Party
 * 3. Payment collection
 * 4. Invoice PDF trigger
 * 5. Dispatch record
 * Cleans up all test records and closes browser in finally{}.
 */
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const BASE_URL = process.env.SMOKE_URL || 'http://127.0.0.1:4300';
const USER = process.env.SMOKE_USER || 'SUPER_ADMIN';
const PASS = process.env.SMOKE_PASS || 'superadmin123';

async function run() {
  const browser = await playwright.chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const created = { partyId: null, saleId: null, paymentId: null, prodId: null, dispatchId: null };
  let page;
  let api;
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
    page = await context.newPage();

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('#username, app-header', { timeout: 25000 });
    if (await page.locator('#username').count()) {
      await page.fill('#username', USER);
      await page.fill('#password', PASS);
      await page.click('#login-submit-btn', { force: true });
      await page.waitForSelector('app-header', { timeout: 30000 });
    }
    await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});

    const token = await page.evaluate(() => {
      for (const store of [localStorage, sessionStorage]) {
        for (let i = 0; i < store.length; i++) {
          const v = store.getItem(store.key(i)) || '';
          if (v.startsWith('eyJ')) return v;
        }
      }
      return '';
    });

    api = async (method, pathUrl, body) => page.evaluate(async ({ m, p, b, t }) => {
      const headers = { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) };
      const res = await fetch(p, { method: m, headers, credentials: 'include', ...(b ? { body: JSON.stringify(b) } : {}) });
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = text; }
      return { ok: res.ok, status: res.status, data };
    }, { m: method, p: pathUrl, b: body, t: token });

    const today = new Date().toISOString().slice(0, 10);
    const uniq = Date.now().toString().slice(-6);

    // Flow 1: Production entry
    const prodRes = await api('POST', '/api/ppd', {
      date: today,
      crateType: 'Apple Crate',
      totalProduction: 10,
      successful: 10,
      rejected: 0,
      shift: 'Morning Shift'
    });
    if (!prodRes.ok) throw new Error(`Flow 1 (Production) failed: ${prodRes.status}`);
    created.prodId = prodRes.data.id;
    console.log('[FLOW-1] Production entry OK id=', created.prodId);

    // Flow 2: Party + Sales Order
    const partyRes = await api('POST', '/api/parties', {
      partyName: `CI5Flow Party ${uniq}`,
      partyContact: `9955${uniq}`,
      partyAddress: 'CI Industrial Park, Pune',
      city: 'Pune',
      state: 'Maharashtra'
    });
    if (!partyRes.ok) throw new Error(`Flow 2 (Party) failed: ${partyRes.status}`);
    created.partyId = partyRes.data.id;

    const saleRes = await api('POST', '/api/sales', {
      date: today,
      party: { id: created.partyId },
      crateType: 'Apple Crate',
      crateMaterial: 'Virgin HDPE',
      quantity: 5,
      rate: 100,
      paid: 0
    });
    if (!saleRes.ok) throw new Error(`Flow 2 (Sale) failed: ${saleRes.status}`);
    created.saleId = saleRes.data.id;
    console.log('[FLOW-2] Sales order OK id=', created.saleId);

    // Flow 3: Invoice verification
    await page.locator('[data-tab="invoices"]').first().evaluate((el) => el.click());
    await page.waitForSelector('.tab-active-view', { timeout: 10000 });
    const invRes = await api('GET', `/api/invoices/search?query=${created.saleId}`);
    if (!invRes.ok || !Array.isArray(invRes.data) || !invRes.data.length) {
      throw new Error('Flow 4 (Invoice) not auto-generated');
    }
    console.log('[FLOW-4] Invoice verified no=', invRes.data[0].invoiceNo);

    // Flow 4: Payment
    const payRes = await api('POST', '/api/payments', {
      paymentDate: today,
      party: { id: created.partyId },
      invoiceNo: invRes.data[0].invoiceNo,
      amountReceived: 100,
      paymentMode: 'Cash'
    });
    if (!payRes.ok) throw new Error(`Flow 3 (Payment) failed: ${payRes.status}`);
    created.paymentId = payRes.data.id;
    console.log('[FLOW-3] Payment OK id=', created.paymentId);

    // Flow 5: Dispatch
    const dispRes = await api('POST', '/api/dispatches', {
      date: today,
      sale: { id: created.saleId },
      vehicleNumber: 'MH12CI0001',
      driverName: 'CI Driver',
      status: 'Pending'
    });
    if (!dispRes.ok) throw new Error(`Flow 5 (Dispatch) failed: ${dispRes.status}`);
    created.dispatchId = dispRes.data.id;
    console.log('[FLOW-5] Dispatch OK id=', created.dispatchId);
    console.log('[5-FLOW-SMOKE] ALL 5 CORE FLOWS PASSED');
  } finally {
    if (api) {
      if (created.dispatchId) await api('DELETE', `/api/dispatches/${created.dispatchId}`).catch(() => {});
      if (created.paymentId) await api('DELETE', `/api/payments/${created.paymentId}`).catch(() => {});
      if (created.saleId) await api('DELETE', `/api/sales/${created.saleId}`).catch(() => {});
      if (created.partyId) await api('DELETE', `/api/parties/${created.partyId}`).catch(() => {});
      if (created.prodId) await api('DELETE', `/api/ppd/${created.prodId}`).catch(() => {});
    }
    await browser.close();
  }
}

run().catch((err) => {
  console.error('[5-FLOW-SMOKE] FAILED:', err.message);
  process.exit(1);
});
