import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import WebSocket from '../../frontend/node_modules/ws/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const USER_DATA_DIR = path.join(__dirname, 'chrome_diag_profile');

const chromeProcess = spawn(CHROME_PATH, [
  '--headless=new',
  '--remote-debugging-port=9225',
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
        http.get('http://127.0.0.1:9225/json/version', r => {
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
  throw new Error('Failed to connect to Chrome CDP port 9225');
}

async function run() {
  try {
    await waitCDP();
    const targets = await new Promise(resolve => {
      http.get('http://127.0.0.1:9225/json/list', r => {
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

    // Click Invoices tab in sidebar
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const item = Array.from(document.querySelectorAll('li, a, button, .nav-item')).find(el => (el.textContent || '').trim().includes('Invoices'));
          if (item) item.click();
        })()
      `
    });

    // Wait for Invoices rows
    for (let i = 0; i < 40; i++) {
      const r = await send('Runtime.evaluate', {
        expression: `document.querySelectorAll('app-invoices tbody tr').length`
      });
      if (r.result && r.result.value > 0) break;
      await new Promise(res => setTimeout(res, 200));
    }

    // Check table headers and rows
    const tableInfo = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const headers = Array.from(document.querySelectorAll('app-invoices thead th')).map(th => th.innerText.trim());
          const rows = Array.from(document.querySelectorAll('app-invoices tbody tr')).slice(0, 3).map(tr => {
            return Array.from(tr.querySelectorAll('td')).map(td => ({
              class: td.className,
              text: td.innerText.trim().replace(/\\s+/g, ' ')
            }));
          });
          return { headers, rows };
        })()
      `,
      returnByValue: true
    });
    console.log('TABLE INFO:', JSON.stringify(tableInfo.result.value, null, 2));

    // Open Modal
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = document.querySelector('app-invoices tbody tr .btn-view');
          if (btn) btn.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 1000));

    // Check modal in screen media
    const screenModal = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const overlay = document.querySelector('.invoice-modal-overlay');
          const card = document.querySelector('.invoice-modal-card');
          const content = document.querySelector('.invoice-bill-content');
          return {
            overlay: !!overlay,
            card: !!card,
            cardRect: card ? card.getBoundingClientRect() : null,
            content: !!content,
            contentRect: content ? content.getBoundingClientRect() : null
          };
        })()
      `,
      returnByValue: true
    });
    console.log('SCREEN MODAL:', screenModal.result.value);

    // Switch to print emulation
    await send('Emulation.setEmulatedMedia', { media: 'print' });
    await new Promise(r => setTimeout(r, 500));

    const printStyles = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const host = document.querySelector('app-invoices');
          const container = document.querySelector('.invoices-enterprise-container');
          const overlay = document.querySelector('.invoice-modal-overlay');
          const card = document.querySelector('.invoice-modal-card');
          const content = document.querySelector('.invoice-bill-content');
          const header = document.querySelector('.invoice-modal-header');
          const footer = document.querySelector('.invoice-modal-footer');
          return {
            hostDisplay: host ? window.getComputedStyle(host).display : null,
            hostVisibility: host ? window.getComputedStyle(host).visibility : null,
            containerDisplay: container ? window.getComputedStyle(container).display : null,
            containerOverflow: container ? window.getComputedStyle(container).overflow : null,
            overlayDisplay: overlay ? window.getComputedStyle(overlay).display : null,
            overlayVisibility: overlay ? window.getComputedStyle(overlay).visibility : null,
            cardDisplay: card ? window.getComputedStyle(card).display : null,
            cardVisibility: card ? window.getComputedStyle(card).visibility : null,
            cardHeight: card ? window.getComputedStyle(card).height : null,
            contentDisplay: content ? window.getComputedStyle(content).display : null,
            contentVisibility: content ? window.getComputedStyle(content).visibility : null,
            contentHeight: content ? window.getComputedStyle(content).height : null,
            headerDisplay: header ? window.getComputedStyle(header).display : null,
            footerDisplay: footer ? window.getComputedStyle(footer).display : null,
          };
        })()
      `,
      returnByValue: true
    });
    console.log('PRINT STYLES:', printStyles.result.value);

    // Test printToPDF
    const pdf = await send('Page.printToPDF', {
      paperWidth: 8.27,
      paperHeight: 11.69,
      marginTop: 0.35,
      marginBottom: 0.35,
      marginLeft: 0.35,
      marginRight: 0.35,
      printBackground: true,
      preferCSSPageSize: true
    });
    const buf = Buffer.from(pdf.data, 'base64');
    console.log('PDF BYTES:', buf.length);

    ws.close();
  } catch (err) {
    console.error('DIAG ERROR:', err);
  } finally {
    try { chromeProcess.kill(); } catch {}
  }
}

run();
