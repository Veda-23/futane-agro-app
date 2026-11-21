import { spawn } from 'child_process';
import http from 'http';
import WebSocket from '../../frontend/node_modules/ws/index.js';

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chromeProcess = spawn(CHROME_PATH, [
  '--headless=new',
  '--remote-debugging-port=9229',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  '--window-size=1440,960'
]);

async function check() {
  await new Promise(r => setTimeout(r, 1200));
  const targets = await new Promise(res => {
    http.get('http://127.0.0.1:9229/json/list', r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d)));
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

  await send('Runtime.evaluate', {
    expression: `(() => {
      const el = Array.from(document.querySelectorAll('li, a, button, .nav-item')).find(e => (e.textContent||'').trim().includes('Reports'));
      if (el) el.click();
    })()`
  });

  for (let i = 0; i < 40; i++) {
    const r = await send('Runtime.evaluate', {
      expression: `document.querySelectorAll('app-reports tbody tr').length`
    });
    if (r.result && r.result.value > 0) break;
    await new Promise(res => setTimeout(res, 200));
  }
  await new Promise(r => setTimeout(r, 1000));

  await send('Emulation.setEmulatedMedia', { media: 'print' });
  await new Promise(r => setTimeout(r, 500));

  const diag = await send('Runtime.evaluate', {
    expression: `(() => {
      const el = document.querySelector('app-reports table');
      const chain = [];
      let cur = el;
      while (cur && cur !== document.documentElement) {
        const cs = window.getComputedStyle(cur);
        chain.push({
          tag: cur.tagName,
          class: cur.className,
          id: cur.id,
          display: cs.display,
          visibility: cs.visibility,
          opacity: cs.opacity,
          height: cs.height,
          overflow: cs.overflow
        });
        cur = cur.parentElement;
      }
      return chain;
    })()`,
    returnByValue: true
  });
  console.log('REPORTS PRINT DOM CHAIN:', JSON.stringify(diag.result.value, null, 2));

  ws.close();
  chromeProcess.kill();
}
check().catch(e => { console.error(e); try { chromeProcess.kill(); } catch {} });
