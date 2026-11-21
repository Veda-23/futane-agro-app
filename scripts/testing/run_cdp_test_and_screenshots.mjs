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
  try {
    const version = await waitCDP();
    const targets = await new Promise(resolve => {
      http.get('http://127.0.0.1:9223/json/list', r => {
        let data = '';
        r.on('data', chunk => data += chunk);
        r.on('end', () => resolve(JSON.parse(data)));
      });
    });

    const pageTarget = targets.find(t => t.type === 'page') || targets[0];
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);

    let id = 1;
    const callbacks = new Map();

    ws.on('message', data => {
      const msg = JSON.parse(data.toString());
      if (msg.id && callbacks.has(msg.id)) {
        const { resolve, reject } = callbacks.get(msg.id);
        callbacks.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      }
    });

    await new Promise(resolve => ws.on('open', resolve));

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const reqId = id++;
        callbacks.set(reqId, { resolve, reject });
        ws.send(JSON.stringify({ id: reqId, method, params }));
      });
    }

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 960,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url: 'http://localhost:4300' });
    await new Promise(r => setTimeout(r, 2000));

    // Handle Authentication: Click UAT Fast Login if login screen is present
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const uat = document.querySelector('.uat-credential-pill');
          if (uat) uat.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 1200));

    // Handle OTP verification if required
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const otpChip = document.querySelector('.uat-otp-quickchip');
          if (otpChip) otpChip.click();
        })()
      `
    });
    console.log('[CDP] Waiting for login & data seeding to settle...');
    await new Promise(r => setTimeout(r, 3500));

    // ────────────────────────────────────────────────────────────────
    // 1. INVOICES TAB
    // ────────────────────────────────────────────────────────────────
    console.log('[CDP] Switching to Invoices tab...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const tab = document.querySelector('[data-tab="invoices"]');
          if (tab) tab.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 2500));

    // Capture 1: Invoices Table Single Action
    console.log('[CDP] Capturing Screenshot 1: Invoices Table Single Action...');
    const shot1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoices_table_single_action.png'), Buffer.from(shot1.data, 'base64'));

    // Click View button or invoice pill on row 1 of Invoices
    console.log('[CDP] Clicking View button on row 1 of Invoices...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const pill = document.querySelector('.invoices-enterprise-container .invoice-no-pill');
          if (pill) { pill.click(); return; }
          const btn = document.querySelector('.invoices-enterprise-container button.btn-view, .invoices-enterprise-container .btn-icon-action.btn-view, .invoices-enterprise-container td.td-actions button');
          if (btn) btn.click();
        })()
      `
    });

    for (let i = 0; i < 25; i++) {
      const modalReady = await send('Runtime.evaluate', {
        expression: `!!document.querySelector('.invoice-modal-card')`
      });
      if (modalReady.result.value) break;
      await new Promise(r => setTimeout(r, 300));
    }
    await new Promise(r => setTimeout(r, 1000));

    // Capture 2: Invoice Modal Preview (Clean Footer, No Duplicate Close)
    console.log('[CDP] Capturing Screenshot 2: Invoice Modal Preview Clean Footer...');
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoice_modal_preview_clean.png'), Buffer.from(shot2.data, 'base64'));

    // Emulate Print Media on Invoices
    console.log('[CDP] Emulating @media print on Invoice Preview...');
    await send('Emulation.setEmulatedMedia', { media: 'print' });
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          window.scrollTo(0, 0);
          const card = document.querySelector('.invoice-modal-card');
          if (card) { card.scrollTop = 0; card.scrollLeft = 0; }
        })()
      `
    });
    await new Promise(r => setTimeout(r, 1200));

    console.log('[CDP] Capturing Screenshot 3: Clean Single-Page A4 Invoice Print...');
    const shot3 = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoice_print_single_page_verified.png'), Buffer.from(shot3.data, 'base64'));

    // Reset print media & close modal
    await send('Emulation.setEmulatedMedia', { media: '' });
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const closeBtn = document.querySelector('.modal-close-btn');
          if (closeBtn) closeBtn.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 1000));

    // ────────────────────────────────────────────────────────────────
    // 2. DISPATCH TAB
    // ────────────────────────────────────────────────────────────────
    console.log('[CDP] Switching to Dispatch Tab...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const tab = document.querySelector('[data-tab="dispatch"]');
          if (tab) tab.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 2000));

    console.log('[CDP] Opening Dispatch Dossier modal...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = document.querySelector('app-dispatch .btn-row-action.btn-view, app-dispatch button.btn-view');
          if (btn) btn.click();
        })()
      `
    });
    for (let i = 0; i < 20; i++) {
      const modalReady = await send('Runtime.evaluate', {
        expression: `!!document.querySelector('.dispatch-dossier-dialog')`
      });
      if (modalReady.result.value) break;
      await new Promise(r => setTimeout(r, 300));
    }
    await new Promise(r => setTimeout(r, 1000));

    // Capture 4: Dispatch Dossier Modal (Clean Footer, No Duplicate Close)
    console.log('[CDP] Capturing Screenshot 4: Dispatch Dossier Modal...');
    const shot4 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'dispatch_dossier_modal_clean.png'), Buffer.from(shot4.data, 'base64'));

    // Emulate Print Media on Dispatch
    console.log('[CDP] Emulating @media print on Dispatch Dossier...');
    await send('Emulation.setEmulatedMedia', { media: 'print' });
    await new Promise(r => setTimeout(r, 1200));

    console.log('[CDP] Capturing Screenshot 5: Dispatch Print Layout...');
    const shot5 = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'dispatch_print_verified.png'), Buffer.from(shot5.data, 'base64'));

    // Reset print media & close dispatch modal
    await send('Emulation.setEmulatedMedia', { media: '' });
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const closeBtn = document.querySelector('.dispatch-dossier-dialog .btn-close, .dispatch-dossier-dialog .modal-close-btn, .dispatch-dossier-dialog [aria-label="Close"]');
          if (closeBtn) closeBtn.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 1000));

    // ────────────────────────────────────────────────────────────────
    // 3. TRANSPORTS TAB
    // ────────────────────────────────────────────────────────────────
    console.log('[CDP] Switching to Transports Tab...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const tab = document.querySelector('[data-tab="transports"]');
          if (tab) tab.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 2000));

    console.log('[CDP] Opening Transport Waybill modal...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = document.querySelector('app-transports .btn-row-action.btn-view, app-transports button.btn-view');
          if (btn) btn.click();
        })()
      `
    });
    for (let i = 0; i < 20; i++) {
      const modalReady = await send('Runtime.evaluate', {
        expression: `!!document.querySelector('.waybill-modal-dialog')`
      });
      if (modalReady.result.value) break;
      await new Promise(r => setTimeout(r, 300));
    }
    await new Promise(r => setTimeout(r, 1000));

    // Capture 6: Transport Waybill Modal (Clean Footer, No Duplicate Close)
    console.log('[CDP] Capturing Screenshot 6: Transport Waybill Modal...');
    const shot6 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'transports_waybill_modal_clean.png'), Buffer.from(shot6.data, 'base64'));

    // Emulate Print Media on Transports
    console.log('[CDP] Emulating @media print on Transport Waybill...');
    await send('Emulation.setEmulatedMedia', { media: 'print' });
    await new Promise(r => setTimeout(r, 1200));

    console.log('[CDP] Capturing Screenshot 7: Transports Print Layout...');
    const shot7 = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'transports_print_verified.png'), Buffer.from(shot7.data, 'base64'));

    // Reset print media & close transport modal
    await send('Emulation.setEmulatedMedia', { media: '' });
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const closeBtn = document.querySelector('.btn-close-modal');
          if (closeBtn) closeBtn.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 1000));

    // ────────────────────────────────────────────────────────────────
    // 4. PARTY TAB
    // ────────────────────────────────────────────────────────────────
    console.log('[CDP] Switching to Party Tab...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const tab = document.querySelector('[data-tab="parties"], [data-tab="party"]');
          if (tab) tab.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 2000));

    console.log('[CDP] Opening Party Dossier modal...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = document.querySelector('app-party .btn-action-icon.btn-view, app-party button.btn-view');
          if (btn) btn.click();
        })()
      `
    });
    for (let i = 0; i < 20; i++) {
      const modalReady = await send('Runtime.evaluate', {
        expression: `!!document.querySelector('.dossier-modal-container')`
      });
      if (modalReady.result.value) break;
      await new Promise(r => setTimeout(r, 300));
    }
    await new Promise(r => setTimeout(r, 1000));

    // Capture 8: Party Dossier Modal (Clean Footer, No Duplicate Close)
    console.log('[CDP] Capturing Screenshot 8: Party Dossier Modal...');
    const shot8 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'party_dossier_modal_clean.png'), Buffer.from(shot8.data, 'base64'));

    // Emulate Print Media on Party
    console.log('[CDP] Emulating @media print on Party Dossier...');
    await send('Emulation.setEmulatedMedia', { media: 'print' });
    await new Promise(r => setTimeout(r, 1200));

    console.log('[CDP] Capturing Screenshot 9: Party Print Layout...');
    const shot9 = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'party_print_verified.png'), Buffer.from(shot9.data, 'base64'));

    ws.close();
    console.log('\n[DONE] All multi-tab visual verification screenshots captured!');
  } catch (err) {
    console.error('[ERROR]', err);
  } finally {
    try {
      chromeProcess.kill();
    } catch { }
  }
}

run();
