const WebSocket = require('../../frontend/node_modules/ws');
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

async function check() {
  const loginRes = await new Promise((res, rej) => {
    const postData = JSON.stringify({ username: 'SUPER_ADMIN', password: 'superadmin123' });
    const req = http.request({
      hostname: '127.0.0.1', port: 8081, path: '/api/users/login', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postData) }
    }, r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d)));
    });
    req.on('error', rej);
    req.write(postData);
    req.end();
  });

  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new',
    '--remote-debugging-port=9235',
    '--disable-gpu',
    '--user-data-dir=' + path.resolve('scripts/testing/chrome_temp_9235'),
    '--window-size=1440,960'
  ]);

  for (let attempt = 0; attempt < 25; attempt++) {
    try {
      const targets = await new Promise((res, rej) => {
        const req = http.get('http://127.0.0.1:9235/json/list', r => {
          let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d)));
        });
        req.on('error', rej);
      });

      if (targets && targets.length) {
        const page = targets[0];
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise(r => ws.on('open', r));

        let id = 1;
        const cb = new Map();
        ws.on('message', d => {
          const m = JSON.parse(d.toString());
          if (m.id && cb.has(m.id)) {
            const { ok, err } = cb.get(m.id);
            cb.delete(m.id);
            if (m.error) err(m.error); else ok(m.result);
          }
        });
        function send(method, params = {}) {
          return new Promise((ok, err) => {
            const reqId = id++;
            cb.set(reqId, { ok, err });
            ws.send(JSON.stringify({ id: reqId, method, params }));
          });
        }

        await send('Page.enable');
        await send('Runtime.enable');
        await send('Network.enable');
        await send('Network.setCacheDisabled', { cacheDisabled: true });
        await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });

        await send('Page.navigate', { url: 'http://127.0.0.1:4300' });
        await new Promise(r => setTimeout(r, 1500));

        const injectCode = '(() => {' +
          'const auth = ' + JSON.stringify(loginRes) + ';' +
          'sessionStorage.setItem("jwtToken", auth.token);' +
          'localStorage.setItem("jwtToken", auth.token);' +
          'sessionStorage.setItem("user", JSON.stringify(auth));' +
          'localStorage.setItem("user", JSON.stringify(auth));' +
          'sessionStorage.setItem("activeTab", "dispatch");' +
          'document.cookie = "erp_session_cookie=" + auth.token + "; path=/; SameSite=Strict";' +
          'location.reload();' +
          '})()';
        await send('Runtime.evaluate', { expression: injectCode });
        await new Promise(r => setTimeout(r, 3000));

        await send('Runtime.evaluate', {
          expression: `document.querySelector('[data-tab="dispatch"]')?.click()`
        });

        // Wait for rows
        for (let i = 0; i < 30; i++) {
          const count = await send('Runtime.evaluate', {
            expression: `document.querySelectorAll('app-dispatch tbody tr').length`,
            returnByValue: true
          });
          if (count.result && count.result.value > 0) break;
          await new Promise(r => setTimeout(r, 300));
        }

        // Open modal
        await send('Runtime.evaluate', {
          expression: `document.querySelector('app-dispatch .btn-view')?.click()`
        });
        await new Promise(r => setTimeout(r, 1200));

        // Check geometry
        const geo = await send('Runtime.evaluate', {
          expression: `
            (() => {
              const overlay = document.querySelector('.dispatch-dossier-overlay');
              const dialog = document.querySelector('.dispatch-dossier-dialog');
              const topBar = document.querySelector('.dossier-top-bar');
              const sheet = document.querySelector('.dispatch-printable-sheet');
              const footerBar = document.querySelector('.dossier-footer-bar');
              const rect = el => {
                if (!el) return null;
                const r = el.getBoundingClientRect();
                return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), width: Math.round(r.width) };
              };
              return {
                windowHeight: window.innerHeight,
                dialogTop: d ? window.getComputedStyle(d).top : null,
                dialogMargin: d ? window.getComputedStyle(d).margin : null,
                dialogTransform: d ? window.getComputedStyle(d).transform : null,
                dialogPosition: d ? window.getComputedStyle(d).position : null,
                overlayJustify: overlay ? window.getComputedStyle(overlay).justifyContent : null,
                overlayAlign: overlay ? window.getComputedStyle(overlay).alignItems : null,
                overlayPadding: overlay ? window.getComputedStyle(overlay).padding : null,
                overlay: rect(overlay),
                dialog: rect(dialog),
                topBar: rect(topBar),
                sheet: rect(sheet),
                footerBar: rect(footerBar)
              };
            })()
          `,
          returnByValue: true
        });
        console.log('Geometry:', JSON.stringify(geo.result.value, null, 2));

        chrome.kill();
        process.exit(0);
      }
    } catch (e) {
      await new Promise(r => setTimeout(r, 500));
    }
  }
}
check();
