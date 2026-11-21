import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import WebSocket from '../../frontend/node_modules/ws/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/5b4dccf4-c34f-44fd-b65e-6a33b7af0bc5';
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const USER_DATA_DIR = path.join(__dirname, 'chrome_clean_profile');

const chromeProcess = spawn(CHROME_PATH, [
  '--headless=new',
  '--remote-debugging-port=9223',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  `--user-data-dir=${USER_DATA_DIR}`,
  '--window-size=1440,960'
]);

async function waitCDP() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await new Promise((resolve, reject) => {
        http.get('http://127.0.0.1:9223/json/version', r => {
          let data = '';
          r.on('data', chunk => data += chunk);
          r.on('end', () => resolve(JSON.parse(data)));
        }).on('error', reject);
      });
      if (res && res.webSocketDebuggerUrl) return res;
    } catch (e) {
      await new Promise(r => setTimeout(r, 300));
    }
  }
  throw new Error('Failed to connect to Chrome CDP port 9223');
}

async function run() {
  console.log('Connecting to Chrome CDP...');
  const v = await waitCDP();
  const ws = new WebSocket(v.webSocketDebuggerUrl);

  let idCounter = 1;
  const pending = new Map();

  ws.on('message', data => {
    const msg = JSON.parse(data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = idCounter++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await new Promise(r => ws.on('open', r));
  console.log('CDP connection established.');

  const targets = await send('Target.getTargets');
  let target = targets.targetInfos.find(t => t.type === 'page');
  let pageSession;

  if (target) {
    const attached = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
    pageSession = attached.sessionId;
  } else {
    const created = await send('Target.createTarget', { url: 'about:blank' });
    const attached = await send('Target.attachToTarget', { targetId: created.targetId, flatten: true });
    pageSession = attached.sessionId;
  }

  const sendSession = (method, params = {}) => new Promise((resolve, reject) => {
    const id = idCounter++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, sessionId: pageSession, method, params }));
  });

  await sendSession('Page.enable');
  await sendSession('Runtime.enable');
  await sendSession('DOM.enable');

  console.log('Navigating to http://localhost:4300 ...');
  await sendSession('Page.navigate', { url: 'http://localhost:4300' });
  await new Promise(r => setTimeout(r, 2500));

  // Auto-login if present
  const loginCheck = await sendSession('Runtime.evaluate', {
    expression: `Boolean(document.querySelector('input[type="password"]'))`,
    returnByValue: true
  });

  if (loginCheck.result.value) {
    console.log('Logging in...');
    await sendSession('Runtime.evaluate', {
      expression: `
        (() => {
          const u = document.querySelector('input[type="text"], input[type="email"]');
          const p = document.querySelector('input[type="password"]');
          const btn = document.querySelector('button[type="submit"], .btn-login, button.btn-primary');
          if (u) { u.value = 'admin'; u.dispatchEvent(new Event('input', { bubbles: true })); }
          if (p) { p.value = 'admin123'; p.dispatchEvent(new Event('input', { bubbles: true })); }
          if (btn) btn.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 2000));
  }

  // Set dark theme to test worst-case print isolation
  await sendSession('Runtime.evaluate', {
    expression: `
      document.body.classList.add('dark-theme');
      document.documentElement.setAttribute('data-theme', 'dark');
    `
  });

  const testResults = [];

  // ── TEST 1: Invoices Tab Table & Modal Print ──
  console.log('\n--- Testing Invoices Tab ---');
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const link = Array.from(document.querySelectorAll('a, button, .nav-item')).find(el => el.textContent.includes('Invoices'));
        if (link) link.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  // Audit Invoices Table
  const invoiceTableAudit = await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const rows = Array.from(document.querySelectorAll('.enterprise-table tbody tr'));
        const headers = Array.from(document.querySelectorAll('.enterprise-table thead th')).map(th => th.textContent.trim().replace(/\\s+/g, ' '));
        const firstRowCells = rows[0] ? Array.from(rows[0].querySelectorAll('td')).map(td => td.textContent.trim().replace(/\\s+/g, ' ')) : [];
        const actionButtons = rows[0] ? Array.from(rows[0].querySelectorAll('td.td-actions button')).length : 0;
        return {
          totalRows: rows.length,
          headers,
          firstRowCells,
          actionButtonsInFirstRow: actionButtons
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Invoice Table Audit:', JSON.stringify(invoiceTableAudit.result.value, null, 2));

  // Open Invoice Preview Modal
  console.log('Opening Invoice Preview Modal...');
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const viewBtn = document.querySelector('.enterprise-table tbody tr .btn-view, .enterprise-table tbody tr button');
        if (viewBtn) viewBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1000));

  // Emulate print media and test PDF generation
  await sendSession('Emulation.setEmulatedMedia', { media: 'print' });
  const invoicePdf = await sendSession('Page.printToPDF', {
    printBackground: true,
    paperWidth: 8.27,
    paperHeight: 11.69,
    marginTop: 0.3,
    marginBottom: 0.3,
    marginLeft: 0.4,
    marginRight: 0.4
  });
  await sendSession('Emulation.setEmulatedMedia', { media: '' });

  const invoicePdfBuffer = Buffer.from(invoicePdf.data, 'base64');
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoices_official_a4_tax_invoice.pdf'), invoicePdfBuffer);
  console.log(`Saved Invoices PDF: ${invoicePdfBuffer.length} bytes`);

  // Capture screen screenshot of modal
  const invoiceModalShot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoices_modal_verified.png'), Buffer.from(invoiceModalShot.data, 'base64'));

  // Close modal
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const closeBtn = document.querySelector('.modal-close-btn, button[aria-label="Close invoice preview"]');
        if (closeBtn) closeBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 800));

  // ── TEST 2: Raw Materials Tab GRN Print ──
  console.log('\n--- Testing Raw Materials Tab ---');
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const link = Array.from(document.querySelectorAll('a, button, .nav-item')).find(el => el.textContent.includes('Raw Materials'));
        if (link) link.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  // Open GRN Modal
  console.log('Opening GRN Inspection Modal...');
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const grnBtn = document.querySelector('.btn-grn-slip, .btn-action-audit, button[title*="Inspection"], button[title*="GRN"], .enterprise-raw-table tbody tr button');
        if (grnBtn) grnBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1000));

  await sendSession('Emulation.setEmulatedMedia', { media: 'print' });
  const grnPdf = await sendSession('Page.printToPDF', {
    printBackground: true,
    paperWidth: 8.27,
    paperHeight: 11.69,
    marginTop: 0.3,
    marginBottom: 0.3,
    marginLeft: 0.4,
    marginRight: 0.4
  });
  await sendSession('Emulation.setEmulatedMedia', { media: '' });

  const grnPdfBuffer = Buffer.from(grnPdf.data, 'base64');
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'raw_materials_grn_note_a4.pdf'), grnPdfBuffer);
  console.log(`Saved Raw Materials GRN PDF: ${grnPdfBuffer.length} bytes`);

  const grnModalShot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'raw_materials_grn_verified.png'), Buffer.from(grnModalShot.data, 'base64'));

  // Close GRN Modal
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const closeBtn = document.querySelector('.drawer-close-btn, .modal-close-btn, button[aria-label="Close"]');
        if (closeBtn) closeBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 800));

  // ── TEST 3: Vendors Tab Dossier Print ──
  console.log('\n--- Testing Vendors Tab ---');
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const link = Array.from(document.querySelectorAll('a, button, .nav-item')).find(el => el.textContent.includes('Vendors'));
        if (link) link.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1500));

  console.log('Opening Vendor Dossier Modal...');
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const dossierBtn = document.querySelector('.btn-dossier, button[title*="Dossier"], .vendor-data-table tbody tr button');
        if (dossierBtn) dossierBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1000));

  await sendSession('Emulation.setEmulatedMedia', { media: 'print' });
  const vendorPdf = await sendSession('Page.printToPDF', {
    printBackground: true,
    paperWidth: 8.27,
    paperHeight: 11.69,
    marginTop: 0.3,
    marginBottom: 0.3,
    marginLeft: 0.4,
    marginRight: 0.4
  });
  await sendSession('Emulation.setEmulatedMedia', { media: '' });

  const vendorPdfBuffer = Buffer.from(vendorPdf.data, 'base64');
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'vendors_dossier_a4.pdf'), vendorPdfBuffer);
  console.log(`Saved Vendor Dossier PDF: ${vendorPdfBuffer.length} bytes`);

  const vendorModalShot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'vendors_dossier_verified.png'), Buffer.from(vendorModalShot.data, 'base64'));

  console.log('\n=== Deep Print & Table Verification Complete ===');
  chromeProcess.kill();
  process.exit(0);
}

run().catch(err => {
  console.error('Test run failed:', err);
  chromeProcess.kill();
  process.exit(1);
});
