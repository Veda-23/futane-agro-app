const WebSocket = require('../../frontend/node_modules/ws');
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

async function test() {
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

  console.log('Got token:', loginRes.token ? 'YES' : 'NO');

  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new',
    '--remote-debugging-port=9232',
    '--disable-gpu',
    '--user-data-dir=' + path.resolve('scripts/testing/chrome_temp_9232'),
    '--window-size=1440,960'
  ]);

  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      const targets = await new Promise((res, rej) => {
        const req = http.get('http://127.0.0.1:9232/json/list', r => {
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

        await send('Page.navigate', { url: 'http://127.0.0.1:4300' });
        await new Promise(r => setTimeout(r, 1500));

        console.log('Injecting session into storage...');
        const injectScript = `
          (() => {
            const auth = ` + JSON.stringify(loginRes) + `;
            sessionStorage.setItem('jwtToken', auth.token);
            localStorage.setItem('jwtToken', auth.token);
            sessionStorage.setItem('user', JSON.stringify(auth));
            localStorage.setItem('user', JSON.stringify(auth));
            sessionStorage.setItem('activeTab', 'dispatch');
            document.cookie = 'erp_session_cookie=' + auth.token + '; path=/; SameSite=Strict';
            location.reload();
          })()
        `;
        await send('Runtime.evaluate', { expression: injectScript });

        await new Promise(r => setTimeout(r, 3500));

        const check = await send('Runtime.evaluate', {
          expression: `
            (() => {
              return {
                hasSidebar: !!document.querySelector('.sidebar'),
                activeTab: document.querySelector('.sidebar-item.active')?.getAttribute('data-tab'),
                hasDispatchTable: !!document.querySelector('app-dispatch')
              };
            })()
          `,
          returnByValue: true
        });
        console.log('Dashboard status after reload:', check.result.value);

        // Take screenshot
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync('C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/chrome_dashboard_logged_in.png', Buffer.from(shot.data, 'base64'));
        console.log('Saved chrome_dashboard_logged_in.png');

        chrome.kill();
        process.exit(0);
      }
    } catch (e) {
      await new Promise(r => setTimeout(r, 500));
    }
  }
}
test().catch(e => { console.error(e); process.exit(1); });
