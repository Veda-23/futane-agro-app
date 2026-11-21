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
    await new Promise(r => setTimeout(r, 1200));

    // Authenticate
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const uat = document.querySelector('.uat-credential-pill');
          if (uat) uat.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 1200));

    // Go to Invoices
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const tab = document.querySelector('[data-tab="invoices"]');
          if (tab) tab.click();
        })()
      `
    });
    await new Promise(r => setTimeout(r, 2000));

    // Click exact row 1 button or invoice pill
    console.log('[CDP] Clicking exact row 1 view button...');
    const clickRes = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const row = document.querySelector('.enterprise-table tbody tr');
          if (row) {
            const btn = row.querySelector('.btn-view, .row-actions-group button, button');
            if (btn) {
              btn.click();
              return 'Clicked row 1 button';
            }
            const pill = row.querySelector('.invoice-no-pill');
            if (pill) {
              pill.click();
              return 'Clicked row 1 invoice pill';
            }
          }
          return 'No row found';
        })()
      `
    });
    console.log('  -> Click result:', clickRes.result.value);
    await new Promise(r => setTimeout(r, 1500));

    // Capture Modal Preview
    console.log('[CDP] Capturing Screenshot: invoice_modal_preview_clean.png...');
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoice_modal_preview_clean.png'), Buffer.from(shot2.data, 'base64'));

    // Emulate print
    console.log('[CDP] Emulating print media...');
    await send('Emulation.setEmulatedMedia', { media: 'print' });
    await new Promise(r => setTimeout(r, 1200));

    console.log('[CDP] Capturing Screenshot: invoice_print_single_page_verified.png...');
    const shot3 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoice_print_single_page_verified.png'), Buffer.from(shot3.data, 'base64'));

    ws.close();
    console.log('[DONE]');
  } catch (err) {
    console.error(err);
  } finally {
    try { chromeProcess.kill(); } catch {}
  }
}

run();
