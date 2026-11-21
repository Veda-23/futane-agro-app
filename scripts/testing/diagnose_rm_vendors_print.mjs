import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import WebSocket from '../../frontend/node_modules/ws/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const USER_DATA_DIR = path.join(__dirname, 'chrome_diag_profile_rm');

const chromeProcess = spawn(CHROME_PATH, [
  '--headless=new',
  '--remote-debugging-port=9226',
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
        http.get('http://127.0.0.1:9226/json/version', r => {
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
  throw new Error('Failed to connect to Chrome CDP port 9226');
}

async function run() {
  try {
    await waitCDP();
    const targets = await new Promise(resolve => {
      http.get('http://127.0.0.1:9226/json/list', r => {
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
    await send('DOM.enable');

    await send('Page.navigate', { url: 'http://localhost:4300' });
    await new Promise(r => setTimeout(r, 2000));

    // Handle Login
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const uat = document.querySelector('.uat-credential-pill');
          if (uat) uat.click();
          const otpChip = document.querySelector('.uat-otp-quickchip');
          if (otpChip) otpChip.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 2500));

    // Turn ON dark theme like user's screenshot
    await send('Runtime.evaluate', {
      expression: `
        document.body.classList.add('dark-theme');
        document.documentElement.setAttribute('data-theme', 'dark');
      `
    });

    // ── TEST RAW MATERIALS ──
    console.log('Testing Raw Materials tab...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const item = Array.from(document.querySelectorAll('li, a, button, .nav-item')).find(el => (el.textContent || '').trim().includes('Raw Materials'));
          if (item) item.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 2000));

    // Find and click inspect / view button in Raw Materials
    const openGRN = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = document.querySelector('app-raw-materials tbody tr .btn-view, app-raw-materials tbody tr button');
          if (btn) { btn.click(); return true; }
          return false;
        })()
      `,
      returnByValue: true
    });
    console.log('Opened GRN in Raw Materials:', openGRN.result.value);
    await new Promise(r => setTimeout(r, 1200));

    // Emulate print
    await send('Emulation.setEmulatedMedia', { media: 'print' });
    await new Promise(r => setTimeout(r, 500));

    const rmPrintStatus = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const tableContainer = document.querySelector('app-raw-materials .table-container, app-raw-materials .table-responsive, app-raw-materials table');
          const modal = document.querySelector('.grn-voucher-dialog, [class*="grn-voucher"]');
          const modalHeader = document.querySelector('.grn-voucher-header');
          const modalFooter = document.querySelector('.grn-voucher-footer');
          const printBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Print Inward Note'));
          return {
            tableContainerDisplay: tableContainer ? window.getComputedStyle(tableContainer).display : 'none',
            tableContainerVisibility: tableContainer ? window.getComputedStyle(tableContainer).visibility : 'none',
            modalDisplay: modal ? window.getComputedStyle(modal).display : 'none',
            modalVisibility: modal ? window.getComputedStyle(modal).visibility : 'none',
            modalHeaderDisplay: modalHeader ? window.getComputedStyle(modalHeader).display : 'none',
            modalFooterDisplay: modalFooter ? window.getComputedStyle(modalFooter).display : 'none',
            printBtnDisplay: printBtn ? window.getComputedStyle(printBtn).display : 'none',
            bodyBg: window.getComputedStyle(document.body).backgroundColor
          };
        })()
      `,
      returnByValue: true
    });
    console.log('RAW MATERIALS PRINT STATUS:', rmPrintStatus.result.value);

    const pdfRM = await send('Page.printToPDF', {
      paperWidth: 8.27,
      paperHeight: 11.69,
      marginTop: 0.35,
      marginBottom: 0.35,
      marginLeft: 0.35,
      marginRight: 0.35,
      printBackground: true
    });
    console.log('RAW MATERIALS PDF BYTES:', Buffer.from(pdfRM.data, 'base64').length);

    // Capture screenshot
    const shotRM = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('C:/Users/Vedant/.gemini/antigravity/brain/5b4dccf4-c34f-44fd-b65e-6a33b7af0bc5/test_rm_print.png', Buffer.from(shotRM.data, 'base64'));

    // Reset media and close modal
    await send('Emulation.setEmulatedMedia', { media: '' });
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const c = document.querySelector('.drawer-close-btn, [aria-label="Close"]');
          if (c) c.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 1000));

    // ── TEST VENDORS ──
    console.log('\nTesting Vendors tab...');
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const item = Array.from(document.querySelectorAll('li, a, button, .nav-item')).find(el => (el.textContent || '').trim().includes('Vendors'));
          if (item) item.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 2000));

    // Find and click inspect / view button in Vendors
    const openVendor = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = document.querySelector('app-vendors tbody tr .btn-dossier, app-vendors tbody tr .btn-view, app-vendors tbody tr button');
          if (btn) { btn.click(); return true; }
          return false;
        })()
      `,
      returnByValue: true
    });
    console.log('Opened Dossier in Vendors:', openVendor.result.value);
    await new Promise(r => setTimeout(r, 1200));

    // Emulate print
    await send('Emulation.setEmulatedMedia', { media: 'print' });
    await new Promise(r => setTimeout(r, 500));

    const vendorPrintStatus = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const tableContainer = document.querySelector('app-vendors .table-container, app-vendors .table-responsive, app-vendors table');
          const modal = document.querySelector('.dossier-voucher-dialog, [class*="dossier"]');
          return {
            tableContainerDisplay: tableContainer ? window.getComputedStyle(tableContainer).display : 'none',
            tableContainerVisibility: tableContainer ? window.getComputedStyle(tableContainer).visibility : 'none',
            modalDisplay: modal ? window.getComputedStyle(modal).display : 'none',
            modalVisibility: modal ? window.getComputedStyle(modal).visibility : 'none',
            bodyBg: window.getComputedStyle(document.body).backgroundColor
          };
        })()
      `,
      returnByValue: true
    });
    console.log('VENDORS PRINT STATUS:', vendorPrintStatus.result.value);

    const pdfVendor = await send('Page.printToPDF', {
      paperWidth: 8.27,
      paperHeight: 11.69,
      marginTop: 0.35,
      marginBottom: 0.35,
      marginLeft: 0.35,
      marginRight: 0.35,
      printBackground: true
    });
    console.log('VENDORS PDF BYTES:', Buffer.from(pdfVendor.data, 'base64').length);

    ws.close();
  } catch (err) {
    console.error('DIAG ERROR:', err);
  } finally {
    try { chromeProcess.kill(); } catch {}
  }
}

run();
