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
const USER_DATA_DIR = path.join(__dirname, 'chrome_rep_profile');

const chromeProcess = spawn(CHROME_PATH, [
  '--headless=new',
  '--remote-debugging-port=9228',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  `--user-data-dir=${USER_DATA_DIR}`,
  '--window-size=1440,960'
]);

async function run() {
  await new Promise(r => setTimeout(r, 1200));
  const targets = await new Promise(resolve => {
    http.get('http://127.0.0.1:9228/json/list', r => {
      let data = '';
      r.on('data', chunk => data += chunk);
      r.on('end', () => resolve(JSON.parse(data)));
    });
  });
  const pageTarget = targets.find(t => t.type === 'page') || targets[0];
  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  let id = 1;
  const cbs = new Map();
  ws.on('message', d => {
    const m = JSON.parse(d);
    if (m.id && cbs.has(m.id)) {
      const { res, rej } = cbs.get(m.id);
      cbs.delete(m.id);
      if (m.error) rej(m.error); else res(m.result);
    }
  });
  await new Promise(r => ws.on('open', r));
  const send = (method, params = {}) => new Promise((res, rej) => {
    const reqId = id++; cbs.set(reqId, { res, rej });
    ws.send(JSON.stringify({ id: reqId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://localhost:4300' });
  await new Promise(r => setTimeout(r, 2000));
  await send('Runtime.evaluate', {
    expression: `(() => {
      const u = document.querySelector('.uat-credential-pill'); if (u) u.click();
      const o = document.querySelector('.uat-otp-quickchip'); if (o) o.click();
    })()`
  });
  await new Promise(r => setTimeout(r, 2500));

  // Navigate to Reports
  await send('Runtime.evaluate', {
    expression: `(() => {
      const el = Array.from(document.querySelectorAll('li, a, button, .nav-item')).find(e => (e.textContent||'').trim().includes('Reports'));
      if (el) el.click();
    })()`
  });
  
  // Wait for reports table rows to load
  for (let i = 0; i < 50; i++) {
    const r = await send('Runtime.evaluate', {
      expression: `document.querySelectorAll('app-reports tbody tr').length`
    });
    if (r.result && r.result.value > 0) {
      console.log('Reports rows ready:', r.result.value);
      break;
    }
    await new Promise(res => setTimeout(res, 250));
  }
  await new Promise(r => setTimeout(r, 1200));

  await send('Emulation.setEmulatedMedia', { media: 'print' });
  const pdf = await send('Page.printToPDF', {
    paperWidth: 8.27, paperHeight: 11.69,
    marginTop: 0.35, marginBottom: 0.35, marginLeft: 0.35, marginRight: 0.35,
    printBackground: true
  });
  const buf = Buffer.from(pdf.data, 'base64');
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'reports_summary_master.pdf'), buf);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'reports_print_master.png'), Buffer.from(shot.data, 'base64'));
  console.log('Reports PDF bytes:', buf.length);
  ws.close();
  chromeProcess.kill();
}
run().catch(e => { console.error(e); try { chromeProcess.kill(); } catch {} });
