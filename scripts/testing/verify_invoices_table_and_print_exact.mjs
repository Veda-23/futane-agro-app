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

  const targets = await send('Target.getTargets');
  let target = targets.targetInfos.find(t => t.type === 'page');
  const attached = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const pageSession = attached.sessionId;

  const sendSession = (method, params = {}) => new Promise((resolve, reject) => {
    const id = idCounter++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, sessionId: pageSession, method, params }));
  });

  await sendSession('Page.enable');
  await sendSession('Runtime.enable');

  // Navigate to login
  await sendSession('Page.navigate', { url: 'http://localhost:4300' });
  await new Promise(r => setTimeout(r, 1500));

  // Check login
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
  await new Promise(r => setTimeout(r, 1500));

  // Navigate to Invoices
  await sendSession('Page.navigate', { url: 'http://localhost:4300/invoices' });
  await new Promise(r => setTimeout(r, 2000));

  // Evaluate Invoices Table details
  const tableData = await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const thead = document.querySelector('.enterprise-table thead');
        const ths = thead ? Array.from(thead.querySelectorAll('th')).map(th => th.innerText.trim().replace(/\\n/g, ' ')) : [];
        const rows = Array.from(document.querySelectorAll('.enterprise-table tbody tr'));
        const rowDetails = rows.slice(0, 5).map(tr => {
          const tds = Array.from(tr.querySelectorAll('td'));
          return {
            idCell: tds[0] ? tds[0].innerText.trim() : '',
            invoiceNoCell: tds[1] ? tds[1].innerText.trim() : '',
            dateCell: tds[2] ? tds[2].innerText.trim() : '',
            partyCell: tds[3] ? tds[3].innerText.trim().split('\\n')[0] : '',
            actionBtnCount: tds[tds.length - 1] ? tds[tds.length - 1].querySelectorAll('button').length : 0
          };
        });
        return {
          headerCount: ths.length,
          headers: ths,
          rowCount: rows.length,
          rowDetails
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Invoices Table Details:', JSON.stringify(tableData.result.value, null, 2));

  // Capture table screenshot
  const tableShot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoices_table_fixed_parity.png'), Buffer.from(tableShot.data, 'base64'));
  console.log('Saved invoices table screenshot: invoices_table_fixed_parity.png');

  // Open modal
  await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const viewBtn = document.querySelector('.enterprise-table tbody tr .btn-view');
        if (viewBtn) viewBtn.click();
      })()
    `
  });
  await new Promise(r => setTimeout(r, 1000));

  // Capture modal screenshot
  const modalShot = await sendSession('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoices_modal_fixed_preview.png'), Buffer.from(modalShot.data, 'base64'));
  console.log('Saved modal screenshot: invoices_modal_fixed_preview.png');

  // Test Print in print media emulation
  await sendSession('Emulation.setEmulatedMedia', { media: 'print' });
  const printEvaluation = await sendSession('Runtime.evaluate', {
    expression: `
      (() => {
        const modalHeader = document.querySelector('.invoice-modal-header');
        const modalFooter = document.querySelector('.invoice-modal-footer');
        const closeBtn = document.querySelector('.modal-close-btn');
        const table = document.querySelector('.enterprise-table');
        const tableContainer = document.querySelector('.table-container');
        const billContent = document.querySelector('.invoice-bill-content');

        return {
          isModalHeaderHidden: modalHeader ? window.getComputedStyle(modalHeader).display === 'none' : true,
          isModalFooterHidden: modalFooter ? window.getComputedStyle(modalFooter).display === 'none' : true,
          isCloseBtnHidden: closeBtn ? window.getComputedStyle(closeBtn).display === 'none' : true,
          isTableHidden: tableContainer ? window.getComputedStyle(tableContainer).display === 'none' : true,
          isBillContentVisible: billContent ? window.getComputedStyle(billContent).display !== 'none' : false,
          billContentBg: billContent ? window.getComputedStyle(billContent).backgroundColor : ''
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Print Media CSS Computed Styles Evaluation:', JSON.stringify(printEvaluation.result.value, null, 2));

  const cleanPdf = await sendSession('Page.printToPDF', {
    printBackground: true,
    paperWidth: 8.27,
    paperHeight: 11.69,
    marginTop: 0.3,
    marginBottom: 0.3,
    marginLeft: 0.4,
    marginRight: 0.4
  });
  await sendSession('Emulation.setEmulatedMedia', { media: '' });

  fs.writeFileSync(path.join(ARTIFACT_DIR, 'invoices_pure_a4_tax_invoice_verified.pdf'), Buffer.from(cleanPdf.data, 'base64'));
  console.log('Saved verified pure A4 Tax Invoice PDF (size:', Buffer.from(cleanPdf.data, 'base64').length, 'bytes)');

  chromeProcess.kill();
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  chromeProcess.kill();
  process.exit(1);
});
