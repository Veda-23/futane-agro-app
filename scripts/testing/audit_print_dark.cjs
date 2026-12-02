const WebSocket = require('../../frontend/node_modules/ws');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

async function main() {
  console.log('Spawning Chrome on 9229...');
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new',
    '--remote-debugging-port=9229',
    '--disable-gpu',
    '--user-data-dir=' + path.resolve('scripts/testing/chrome_temp_9229'),
    '--window-size=1440,960'
  ]);

  await new Promise(r => setTimeout(r, 1000));

  let targets = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      targets = await new Promise((res, rej) => {
        const req = http.get('http://127.0.0.1:9229/json/list', r => {
          let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d)));
        });
        req.on('error', rej);
      });
      if (targets && targets.length) break;
    } catch (e) {
      await new Promise(r => setTimeout(r, 500));
    }
  }

  const page = targets.find(t => t.type === 'page') || targets[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);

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

  await new Promise(r => ws.on('open', r));
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const reqId = id++;
      callbacks.set(reqId, { resolve, reject });
      ws.send(JSON.stringify({ id: reqId, method, params }));
    });
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });

  console.log('Navigating to http://127.0.0.1:4300...');
  await send('Page.navigate', { url: 'http://127.0.0.1:4300' });
  await new Promise(r => setTimeout(r, 2000));

  console.log('Clicking .uat-credential-pill for 1-click UAT login...');
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const pill = document.querySelector('.uat-credential-pill');
        if (pill) { pill.click(); return true; }
        return false;
      })()
    `
  });

  console.log('Waiting for authentication or OTP...');
  let loggedIn = false;
  for (let i = 0; i < 40; i++) {
    const res = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const otpChip = document.querySelector('.uat-otp-quickchip');
          if (otpChip) {
            otpChip.click();
            document.querySelector('#otp-verify-submit-btn')?.click();
            return 'otp_handled';
          }
          if (document.querySelector('.sidebar') || document.querySelector('.dashboard-container') || document.querySelector('app-header')) {
            return 'logged_in';
          }
          return 'waiting';
        })()
      `,
      returnByValue: true
    });
    const val = res && res.result ? res.result.value : null;
    if (val === 'logged_in') {
      console.log('Successfully logged in at attempt', i);
      loggedIn = true;
      break;
    }
    await new Promise(r => setTimeout(r, 500));
  }
  console.log('Final loggedIn status:', loggedIn);
  await new Promise(r => setTimeout(r, 1500));

  console.log('Navigating to Dispatch tab...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('[data-tab="dispatch"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 2000));

  console.log('Opening Dispatch modal...');
  const openRes = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('app-dispatch .btn-view, app-dispatch .btn-row-action, app-dispatch tbody tr button');
        if (btn) { btn.click(); return { clicked: true, text: btn.innerText }; }
        return { clicked: false, count: document.querySelectorAll('app-dispatch tbody tr').length };
      })()
    `,
    returnByValue: true
  });
  console.log('Open modal res:', JSON.stringify(openRes.value));
  await new Promise(r => setTimeout(r, 1500));

  const screenPop = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'test_popcard_dispatch.png'), Buffer.from(screenPop.data, 'base64'));
  console.log('Captured test_popcard_dispatch.png');

  // Emulate Print Media
  await send('Emulation.setEmulatedMedia', { media: 'print' });
  await new Promise(r => setTimeout(r, 500));

  const screenPrint = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'test_print_dispatch.png'), Buffer.from(screenPrint.data, 'base64'));
  console.log('Captured test_print_dispatch.png');

  // Find any dark elements visible in print media
  const darkAudit = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const all = Array.from(document.querySelectorAll('*'));
        const darkElements = [];
        for (const el of all) {
          const s = window.getComputedStyle(el);
          if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') continue;
          const bg = s.backgroundColor;
          const rect = el.getBoundingClientRect();
          if (rect.width > 20 && rect.height > 20) {
            const m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
            if (m) {
              const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3]);
              const a = m[4] !== undefined ? parseFloat(m[4]) : 1.0;
              // Check if dark (excluding pure emerald)
              if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                darkElements.push({
                  tag: el.tagName,
                  className: typeof el.className === 'string' ? el.className : '',
                  id: el.id,
                  bg: bg,
                  width: rect.width,
                  height: rect.height,
                  top: rect.top,
                  left: rect.left,
                  position: s.position,
                  zIndex: s.zIndex
                });
              }
            }
          }
        }
        return darkElements;
      })()
    `,
    returnByValue: true
  });
  console.log('Dark elements in print media:', JSON.stringify(darkAudit.result ? darkAudit.result.value : darkAudit, null, 2));

  // Also check Vendors
  console.log('\nNavigating to Vendors tab...');
  await send('Emulation.setEmulatedMedia', { media: '' });
  await send('Runtime.evaluate', {
    expression: `
      document.querySelector('.btn-close-modal')?.click();
      document.querySelector('[data-tab="vendors"]')?.click();
    `
  });
  await new Promise(r => setTimeout(r, 2000));

  console.log('Opening Vendors modal...');
  const openVnd = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('app-vendors .btn-dossier, app-vendors .btn-row-action, app-vendors tbody tr button');
        if (btn) { btn.click(); return { clicked: true }; }
        return { clicked: false, count: document.querySelectorAll('app-vendors tbody tr').length };
      })()
    `,
    returnByValue: true
  });
  console.log('Open Vendors modal res:', JSON.stringify(openVnd.value));
  await new Promise(r => setTimeout(r, 1500));

  const screenPopVnd = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'test_popcard_vendors.png'), Buffer.from(screenPopVnd.data, 'base64'));

  await send('Emulation.setEmulatedMedia', { media: 'print' });
  await new Promise(r => setTimeout(r, 500));

  const screenPrintVnd = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'test_print_vendors.png'), Buffer.from(screenPrintVnd.data, 'base64'));

  const darkAuditVnd = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const all = Array.from(document.querySelectorAll('*'));
        const darkElements = [];
        for (const el of all) {
          const s = window.getComputedStyle(el);
          if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') continue;
          const bg = s.backgroundColor;
          const rect = el.getBoundingClientRect();
          if (rect.width > 20 && rect.height > 20) {
            const m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
            if (m) {
              const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3]);
              const a = m[4] !== undefined ? parseFloat(m[4]) : 1.0;
              if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                darkElements.push({
                  tag: el.tagName,
                  className: typeof el.className === 'string' ? el.className : '',
                  id: el.id,
                  bg: bg,
                  width: rect.width,
                  height: rect.height,
                  top: rect.top,
                  left: rect.left,
                  position: s.position,
                  zIndex: s.zIndex
                });
              }
            }
          }
        }
        return darkElements;
      })()
    `,
    returnByValue: true
  });
  console.log('Vendors dark elements in print media:', JSON.stringify(darkAuditVnd.result ? darkAuditVnd.result.value : darkAuditVnd, null, 2));

  chrome.kill();
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
