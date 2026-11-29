import http from 'http';
import WebSocket from '../frontend/node_modules/ws/index.js';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

console.log('Spawning Google Chrome with CDP on port 9228...');
const chromeProcess = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new',
  '--remote-debugging-port=9228',
  '--disable-gpu',
  '--user-data-dir=' + path.resolve('scripts/testing/chrome_test_9228'),
  '--window-size=1440,960'
]);

async function waitCDP() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await new Promise((resolve, reject) => {
        http.get('http://127.0.0.1:9228/json/version', r => {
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
}

async function run() {
  await waitCDP();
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

  console.log('Navigating to http://127.0.0.1:4300 ...');
  await send('Page.navigate', { url: 'http://127.0.0.1:4300' });
  await new Promise(r => setTimeout(r, 2500));

  console.log('Clicking .uat-credential-pill...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('.uat-credential-pill')?.click()`
  });

  console.log('Waiting for OTP chip to appear in DOM...');
  let otpReady = false;
  for (let i = 0; i < 25; i++) {
    const checkOtp = await send('Runtime.evaluate', {
      expression: `!!document.querySelector('.uat-otp-quickchip')`
    });
    if (checkOtp.result.value) {
      otpReady = true;
      console.log('OTP chip appeared at T+' + ((i + 1) * 400) + 'ms');
      break;
    }
    await new Promise(r => setTimeout(r, 400));
  }

  if (otpReady) {
    console.log('Clicking .uat-otp-quickchip to auto-fill OTP...');
    await send('Runtime.evaluate', {
      expression: `document.querySelector('.uat-otp-quickchip')?.click()`
    });
    await new Promise(r => setTimeout(r, 300));
    console.log('Submitting OTP verification...');
    await send('Runtime.evaluate', {
      expression: `document.querySelector('#otp-verify-submit-btn')?.click()`
    });
  } else {
    console.log('No OTP chip appeared, checking if already in dashboard...');
  }

  console.log('Waiting for .sidebar to mount...');
  for (let i = 0; i < 30; i++) {
    const checkSidebar = await send('Runtime.evaluate', {
      expression: `!!document.querySelector('.sidebar')`
    });
    if (checkSidebar.result.value) {
      console.log('Sidebar mounted at T+' + ((i + 1) * 500) + 'ms');
      break;
    }
    await new Promise(r => setTimeout(r, 500));
  }

  // ── TEST 1: DISPATCH TAB ──
  console.log('\n================ Testing DISPATCH Tab on Chrome ================');
  await send('Runtime.evaluate', { expression: `document.querySelector('[data-tab="dispatch"]')?.click()` });
  await new Promise(r => setTimeout(r, 2000));

  // Open modal
  const dispatchClickResult = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('app-dispatch .btn-view, app-dispatch .btn-row-action, app-dispatch tbody tr button');
        if (btn) {
          btn.click();
          return { clicked: true, title: btn.title };
        }
        return { clicked: false };
      })()
    `,
    returnByValue: true
  });
  console.log('Dispatch view button click:', JSON.stringify(dispatchClickResult.value));
  await new Promise(r => setTimeout(r, 1200));

  // Screenshot popcard in screen mode
  const screenShotDispatch = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_verified_popcard_dispatch.png'), Buffer.from(screenShotDispatch.data, 'base64'));
  console.log('Saved chrome_verified_popcard_dispatch.png');

  // Emulate Print Media
  await send('Emulation.setEmulatedMedia', { media: 'print' });
  await new Promise(r => setTimeout(r, 500));

  // Screenshot print preview
  const printShotDispatch = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_verified_print_dispatch.png'), Buffer.from(printShotDispatch.data, 'base64'));
  console.log('Saved chrome_verified_print_dispatch.png');

  // Generate real Chrome A4 PDF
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
  console.log('Saved real Chrome PDF chrome_delivery_challan.pdf (size:', pdfDispatch.data.length, 'bytes)');

  // Print DOM audit
  const dispatchAudit = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const els = Array.from(document.querySelectorAll('*'));
        let darkCount = 0;
        for (const el of els) {
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
          const bg = style.backgroundColor;
          const rect = el.getBoundingClientRect();
          if (rect.width > 40 && rect.height > 25) {
            const m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
            if (m) {
              const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3]);
              const a = m[4] !== undefined ? parseFloat(m[4]) : 1.0;
              if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                darkCount++;
              }
            }
          }
        }
        return {
          darkElementsInPrint: darkCount,
          hasLetterhead: !!document.querySelector('.print-official-letterhead, .letterhead-header, .dispatch-dossier-header'),
          hasSeal: !!document.querySelector('.corporate-seal, .official-corporate-seal')
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Dispatch Chrome Print Audit:', JSON.stringify(dispatchAudit.value, null, 2));

  // Reset to screen media
  await send('Emulation.setEmulatedMedia', { media: 'screen' });
  await send('Runtime.evaluate', { expression: `document.querySelector('.btn-close-modal, .drawer-close-btn')?.click()` });
  await new Promise(r => setTimeout(r, 800));

  // ── TEST 2: VENDORS TAB ──
  console.log('\n================ Testing VENDORS Tab on Chrome ================');
  await send('Runtime.evaluate', { expression: `document.querySelector('[data-tab="vendors"]')?.click()` });
  await new Promise(r => setTimeout(r, 2000));

  const vendorClickResult = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('app-vendors .btn-dossier, app-vendors .btn-view, app-vendors .btn-row-action, app-vendors tbody tr button');
        if (btn) {
          btn.click();
          return { clicked: true, title: btn.title };
        }
        return { clicked: false };
      })()
    `,
    returnByValue: true
  });
  console.log('Vendor view button click:', JSON.stringify(vendorClickResult.value));
  await new Promise(r => setTimeout(r, 1200));

  // Screenshot popcard in screen mode
  const screenShotVendor = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_verified_popcard_vendors.png'), Buffer.from(screenShotVendor.data, 'base64'));
  console.log('Saved chrome_verified_popcard_vendors.png');

  // Emulate Print Media
  await send('Emulation.setEmulatedMedia', { media: 'print' });
  await new Promise(r => setTimeout(r, 500));

  // Screenshot print preview
  const printShotVendor = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_verified_print_vendors.png'), Buffer.from(printShotVendor.data, 'base64'));
  console.log('Saved chrome_verified_print_vendors.png');

  // Generate real Chrome A4 PDF
  const pdfVendor = await send('Page.printToPDF', {
    paperWidth: 8.27,
    paperHeight: 11.69,
    marginTop: 0.35,
    marginBottom: 0.35,
    marginLeft: 0.35,
    marginRight: 0.35,
    printBackground: true
  });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'chrome_supplier_dossier.pdf'), Buffer.from(pdfVendor.data, 'base64'));
  console.log('Saved real Chrome PDF chrome_supplier_dossier.pdf (size:', pdfVendor.data.length, 'bytes)');

  // Print DOM audit
  const vendorAudit = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const els = Array.from(document.querySelectorAll('*'));
        let darkCount = 0;
        for (const el of els) {
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
          const bg = style.backgroundColor;
          const rect = el.getBoundingClientRect();
          if (rect.width > 40 && rect.height > 25) {
            const m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
            if (m) {
              const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3]);
              const a = m[4] !== undefined ? parseFloat(m[4]) : 1.0;
              if (a > 0.05 && r < 60 && g < 70 && b < 80 && !(r === 6 && g === 95 && b === 70)) {
                darkCount++;
              }
            }
          }
        }
        return {
          darkElementsInPrint: darkCount,
          hasLetterhead: !!document.querySelector('.print-official-letterhead, .letterhead-header, .dossier-letterhead'),
          hasSeal: !!document.querySelector('.corporate-seal, .official-corporate-seal')
        };
      })()
    `,
    returnByValue: true
  });
  console.log('Vendor Chrome Print Audit:', JSON.stringify(vendorAudit.value, null, 2));

  ws.close();
  chromeProcess.kill();
  console.log('\n================ GOOGLE CHROME VERIFICATION COMPLETE ================');
}

run().catch(err => {
  console.error('Error during Chrome test:', err);
  try { chromeProcess.kill(); } catch (e) {}
});
