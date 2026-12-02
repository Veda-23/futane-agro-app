const WebSocket = require('../../frontend/node_modules/ws');
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

async function main() {
  console.log('Logging in via API...');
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

  console.log('Got auth token:', !!loginRes.token);

  console.log('Launching Google Chrome...');
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new',
    '--remote-debugging-port=9234',
    '--disable-gpu',
    '--user-data-dir=' + path.resolve('scripts/testing/chrome_temp_9234'),
    '--window-size=1440,960'
  ]);

  for (let attempt = 0; attempt < 25; attempt++) {
    try {
      const targets = await new Promise((res, rej) => {
        const req = http.get('http://127.0.0.1:9234/json/list', r => {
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
          if (m.method === 'Runtime.consoleAPICalled') {
            console.log('[CONSOLE]', m.params.type, m.params.args.map(a => a.value || a.description).join(' '));
          }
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

        console.log('Navigating to http://127.0.0.1:4300...');
        await send('Page.navigate', { url: 'http://127.0.0.1:4300' });
        await new Promise(r => setTimeout(r, 1500));

        console.log('Injecting session into storage and reloading...');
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

        console.log('Clicking Dispatch sidebar item...');
        await send('Runtime.evaluate', {
          expression: `
            (() => {
              const el = document.querySelector('[data-tab="dispatch"]');
              if (el) el.click();
              return !!el;
            })()
          `
        });

        console.log('Waiting for Dispatch table rows to render...');
        for (let i = 0; i < 30; i++) {
          const rowCountRes = await send('Runtime.evaluate', {
            expression: `document.querySelectorAll('app-dispatch tbody tr').length`,
            returnByValue: true
          });
          const count = rowCountRes.result ? rowCountRes.result.value : 0;
          if (count > 0) {
            console.log(`Dispatch table loaded with ${count} rows at check ${i}`);
            break;
          }
          await new Promise(r => setTimeout(r, 400));
        }

        console.log('Opening Dispatch modal dialog...');
        const clickRes = await send('Runtime.evaluate', {
          expression: `
            (() => {
              const btn = document.querySelector('app-dispatch .btn-view, app-dispatch .btn-row-action, app-dispatch tbody tr button');
              if (btn) { btn.click(); return { clicked: true, title: btn.title }; }
              return { clicked: false, rowCount: document.querySelectorAll('app-dispatch tbody tr').length };
            })()
          `,
          returnByValue: true
        });
        console.log('Click modal res:', clickRes.result ? clickRes.result.value : clickRes);
        await new Promise(r => setTimeout(r, 1500));

        // Screen popcard screenshot
        const shotPop = await send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_verified_popcard_dispatch.png'), Buffer.from(shotPop.data, 'base64'));
        console.log('Saved chrome_verified_popcard_dispatch.png');

        // Emulate Print Media
        await send('Emulation.setEmulatedMedia', { media: 'print' });
        await new Promise(r => setTimeout(r, 600));

        // Print preview screenshot
        const shotPrint = await send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_verified_print_dispatch.png'), Buffer.from(shotPrint.data, 'base64'));
        console.log('Saved chrome_verified_print_dispatch.png');

        // Real Chrome PDF
        const pdfDispatch = await send('Page.printToPDF', {
          paperWidth: 8.27,
          paperHeight: 11.69,
          marginTop: 0.35,
          marginBottom: 0.35,
          marginLeft: 0.35,
          marginRight: 0.35,
          printBackground: true
        });
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_delivery_challan.pdf'), Buffer.from(pdfDispatch.data, 'base64'));
        console.log('Saved chrome_delivery_challan.pdf (size:', pdfDispatch.data.length, 'bytes)');

        // Audit dark elements in Dispatch print
        const auditDispatch = await send('Runtime.evaluate', {
          expression: `
            (() => {
              const els = Array.from(document.querySelectorAll('*'));
              const dark = [];
              for (const el of els) {
                const s = window.getComputedStyle(el);
                if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') continue;
                const rect = el.getBoundingClientRect();
                if (rect.width > 30 && rect.height > 30) {
                  const m = s.backgroundColor.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
                  if (m) {
                    const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3]);
                    const a = m[4] !== undefined ? parseFloat(m[4]) : 1.0;
                    if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                      dark.push({ tag: el.tagName, class: el.className, bg: s.backgroundColor, top: rect.top, h: rect.height });
                    }
                  }
                }
              }
              return dark;
            })()
          `,
          returnByValue: true
        });
        console.log('Dispatch dark elements in print:', JSON.stringify(auditDispatch.result ? auditDispatch.result.value : [], null, 2));

        // ── NOW TEST VENDORS TAB ──
        console.log('\nTesting VENDORS Tab...');
        await send('Emulation.setEmulatedMedia', { media: '' });
        await send('Runtime.evaluate', {
          expression: `
            document.querySelector('.btn-close-modal')?.click();
            document.querySelector('[data-tab="vendors"]')?.click();
          `
        });
        await new Promise(r => setTimeout(r, 2500));

        const clickVnd = await send('Runtime.evaluate', {
          expression: `
            (() => {
              const btn = document.querySelector('app-vendors .btn-dossier, app-vendors .btn-row-action, app-vendors tbody tr button');
              if (btn) { btn.click(); return { clicked: true, title: btn.title }; }
              return { clicked: false, rowCount: document.querySelectorAll('app-vendors tbody tr').length };
            })()
          `,
          returnByValue: true
        });
        console.log('Click Vendors modal res:', clickVnd.result ? clickVnd.result.value : clickVnd);
        await new Promise(r => setTimeout(r, 1500));

        const shotPopVnd = await send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_verified_popcard_vendors.png'), Buffer.from(shotPopVnd.data, 'base64'));
        console.log('Saved chrome_verified_popcard_vendors.png');

        await send('Emulation.setEmulatedMedia', { media: 'print' });
        await new Promise(r => setTimeout(r, 600));

        const shotPrintVnd = await send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_verified_print_vendors.png'), Buffer.from(shotPrintVnd.data, 'base64'));
        console.log('Saved chrome_verified_print_vendors.png');

        const pdfVnd = await send('Page.printToPDF', {
          paperWidth: 8.27,
          paperHeight: 11.69,
          marginTop: 0.35,
          marginBottom: 0.35,
          marginLeft: 0.35,
          marginRight: 0.35,
          printBackground: true
        });
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_supplier_dossier.pdf'), Buffer.from(pdfVnd.data, 'base64'));
        console.log('Saved chrome_supplier_dossier.pdf (size:', pdfVnd.data.length, 'bytes)');

        const auditVnd = await send('Runtime.evaluate', {
          expression: `
            (() => {
              const els = Array.from(document.querySelectorAll('*'));
              const dark = [];
              for (const el of els) {
                const s = window.getComputedStyle(el);
                if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') continue;
                const rect = el.getBoundingClientRect();
                if (rect.width > 30 && rect.height > 30) {
                  const m = s.backgroundColor.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
                  if (m) {
                    const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3]);
                    const a = m[4] !== undefined ? parseFloat(m[4]) : 1.0;
                    if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                      dark.push({ tag: el.tagName, class: el.className, bg: s.backgroundColor, top: rect.top, h: rect.height });
                    }
                  }
                }
              }
              return dark;
            })()
          `,
          returnByValue: true
        });
        console.log('Vendors dark elements in print:', JSON.stringify(auditVnd.result ? auditVnd.result.value : [], null, 2));

        chrome.kill();
        process.exit(0);
      }
    } catch (e) {
      await new Promise(r => setTimeout(r, 500));
    }
  }
}

main().catch(e => { console.error(e); process.exit(1); });
