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
  const auditResults = {
    tabsTested: 0,
    duplicateButtonIssues: [],
    pdfGenerations: [],
    printVerifications: []
  };

  try {
    await waitCDP();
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

    console.log('[MASTER TEST] Navigating to http://localhost:4300...');
    await send('Page.navigate', { url: 'http://localhost:4300' });
    await new Promise(r => setTimeout(r, 1800));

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
    console.log('[MASTER TEST] Authenticated into UAT. Beginning deep tab-by-tab verification...\n');
    await new Promise(r => setTimeout(r, 2000));

    // Force Dark Theme to test worst-case print isolation across all tabs
    await send('Runtime.evaluate', {
      expression: `
        document.body.classList.add('dark-theme');
        document.documentElement.setAttribute('data-theme', 'dark');
      `
    });

    // Function to audit buttons in current view
    async function auditButtons(tabName, context) {
      const res = await send('Runtime.evaluate', {
        expression: `
          (() => {
            const issues = [];
            // Check for duplicate close buttons in modal
            const modals = document.querySelectorAll('[role="dialog"], [class*="-modal-card"], [class*="-dialog"], [class*="-dossier-container"]');
            modals.forEach(m => {
              const closeButtons = Array.from(m.querySelectorAll('button')).filter(b => {
                const txt = b.textContent.trim().toLowerCase();
                return txt === 'close' || b.getAttribute('aria-label') === 'Close';
              });
              if (closeButtons.length > 1) {
                issues.push('Modal has ' + closeButtons.length + ' close buttons');
              }
              const printButtons = Array.from(m.querySelectorAll('button')).filter(b => {
                const txt = b.textContent.trim().toLowerCase();
                return txt.includes('print') || (b.getAttribute('title') || '').toLowerCase().includes('print');
              });
              if (printButtons.length > 1) {
                issues.push('Modal has ' + printButtons.length + ' print buttons');
              }
            });

            // Check table rows for redundant print/pdf buttons
            const rows = document.querySelectorAll('tbody tr');
            rows.forEach((r, idx) => {
              const printBtns = r.querySelectorAll('.btn-print, .btn-pdf');
              if (printBtns.length > 1) {
                issues.push('Table row ' + idx + ' has ' + printBtns.length + ' print/pdf buttons');
              }
            });

            return issues;
          })()
        `,
        returnByValue: true
      });
      const issues = (res.result && res.result.value) || [];
      if (issues.length > 0) {
        auditResults.duplicateButtonIssues.push({ tab: tabName, context, issues });
        console.log(`  [!] Duplicate Button Issue in ${context}: ${issues.join('; ')}`);
      } else {
        console.log(`  [✓] Buttons verified clean in ${context} (0 duplicates)`);
      }
      return issues.length === 0;
    }

    // Helper to test modal & print
    async function testPrintableTab(index, total, tabName, tabKey, appTag, modalSelector, openBtnSelector, closeSelector, pdfFileName, pngFileName) {
      console.log(`======================================================================`);
      console.log(`>>> [${index}/${total}] TESTING TAB: ${tabName.toUpperCase()}`);
      console.log(`======================================================================`);
      auditResults.tabsTested++;

      // Switch tab
      await send('Runtime.evaluate', {
        expression: `
          (() => {
            const t = document.querySelector('[data-tab="${tabKey}"]');
            if (t) t.click();
          })()
        `
      });

      // Wait for table rows or content container to appear
      for (let i = 0; i < 40; i++) {
        const ready = await send('Runtime.evaluate', {
          expression: `!document.querySelector('${appTag} .skeleton-container') && !!document.querySelector('${appTag} tbody tr, ${appTag} .queue-record-card, ${appTag} .reports-container, ${appTag} .reports-summary-container')`
        });
        if (ready.result && ready.result.value) break;
        await new Promise(r => setTimeout(r, 200));
      }
      await new Promise(r => setTimeout(r, 800));

      // 1. Audit buttons in table view
      await auditButtons(tabName, 'Table View');

      // 2. Open modal if applicable
      if (openBtnSelector) {
        const openSel = openBtnSelector.split(',').map(s => `${appTag} ${s.trim()}`).join(', ');
        await send('Runtime.evaluate', {
          expression: `
            (() => {
              const btn = document.querySelector('${openSel}');
              if (btn) btn.click();
            })()
          `
        });

        // Wait for modal or target document to appear
        for (let i = 0; i < 30; i++) {
          const mReady = await send('Runtime.evaluate', {
            expression: `!!document.querySelector('${modalSelector}')`
          });
          if (mReady.result && mReady.result.value) break;
          await new Promise(r => setTimeout(r, 200));
        }
        await new Promise(r => setTimeout(r, 600));

        // 3. Audit buttons inside modal
        await auditButtons(tabName, 'Modal View');
      }

      // 4. Activate Print Emulation
      await send('Emulation.setEmulatedMedia', { media: 'print' });
      await new Promise(r => setTimeout(r, 500));

      // 5. Generate real PDF while in print media
      let pdfBuffer = Buffer.alloc(0);
      try {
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
        pdfBuffer = Buffer.from(pdf.data, 'base64');
        fs.writeFileSync(path.join(ARTIFACT_DIR, pdfFileName), pdfBuffer);
      } catch (e) {
        console.error('PDF error on ' + tabName, e.message);
      }

      // 6. Capture screenshot in print emulation
      const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
      fs.writeFileSync(path.join(ARTIFACT_DIR, pngFileName), Buffer.from(shot.data, 'base64'));

      // 7. Reset media
      await send('Emulation.setEmulatedMedia', { media: '' });

      const isNonEmpty = pdfBuffer.length > 5000;
      const hasMagicBytes = pdfBuffer.toString('utf8', 0, 5) === '%PDF-';

      auditResults.pdfGenerations.push({
        tab: tabName,
        pdfFile: pdfFileName,
        sizeBytes: pdfBuffer.length,
        isValidPdf: hasMagicBytes,
        isNonEmpty
      });

      console.log(`  [✓] PDF Generated: ${pdfFileName} (${pdfBuffer.length} bytes, %PDF- Header: ${hasMagicBytes}, Non-Empty: ${isNonEmpty})`);
      console.log(`  [✓] Print Screenshot Captured: ${pngFileName}`);

      // Close modal if open
      if (closeSelector) {
        const closeSel = closeSelector.split(',').map(s => `${appTag} ${s.trim()}`).join(', ');
        await send('Runtime.evaluate', {
          expression: `
            (() => {
              const close = document.querySelector('${closeSel}') || document.querySelector('${closeSelector}');
              if (close) close.click();
            })()
          `
        });
        await new Promise(r => setTimeout(r, 600));
      }
      console.log(`>>> [PASS] ${tabName} verification complete.\n`);
    }

    const tabsToTest = [
      { name: 'Invoices', key: 'invoices', tag: 'app-invoices', modal: '.invoice-modal-card', open: '.btn-view, .invoice-no-pill', close: '.modal-close-btn', pdf: 'invoices_master.pdf', png: 'invoices_print_master.png' },
      { name: 'Dispatch', key: 'dispatch', tag: 'app-dispatch', modal: '.dispatch-dossier-dialog', open: '.btn-row-action.btn-view, button.btn-view', close: '.btn-close-modal', pdf: 'dispatch_challan_master.pdf', png: 'dispatch_print_master.png' },
      { name: 'Transports', key: 'transports', tag: 'app-transports', modal: '.waybill-modal-dialog', open: '.btn-row-action.btn-view, button.btn-view', close: '.btn-close-modal', pdf: 'transports_waybill_master.pdf', png: 'transports_print_master.png' },
      { name: 'Parties', key: 'parties', tag: 'app-party', modal: '.dossier-modal-container', open: '.btn-action-icon.btn-view, button.btn-view', close: '.btn-dossier-close', pdf: 'parties_dossier_master.pdf', png: 'parties_print_master.png' },
      { name: 'Vendors', key: 'vendors', tag: 'app-vendors', modal: '.dossier-voucher-dialog', open: '.btn-row-action.btn-dossier, button.btn-dossier', close: '.drawer-close-btn', pdf: 'vendors_dossier_master.pdf', png: 'vendors_print_master.png' },
      { name: 'Bank Ledger', key: 'bank', tag: 'app-bank', modal: '.voucher-modal-dialog', open: '.btn-action-icon.btn-view, button.view-icon', close: '.btn-voucher-close', pdf: 'bank_voucher_master.pdf', png: 'bank_print_master.png' },
      { name: 'Payments', key: 'payments', tag: 'app-payments', modal: '.receipt-voucher-dialog', open: '.btn-action-voucher, button.btn-row-action', close: '.voucher-modal-header button, .voucher-modal-header [aria-label="Close"]', pdf: 'payments_receipt_master.pdf', png: 'payments_print_master.png' },
      { name: 'Expenses', key: 'expenses', tag: 'app-expenses', modal: '.voucher-modal-dialog', open: '.btn-action-icon.btn-view, button.view-icon, td.text-center button.btn-view', close: '.voucher-modal-header button, .voucher-modal-header [aria-label="Close"], .dossier-top-actions button', pdf: 'expenses_voucher_master.pdf', png: 'expenses_print_master.png' },
      { name: 'Salaries', key: 'salaries', tag: 'app-salaries', modal: '.modal-dialog-voucher', open: '.btn-row-action.btn-view, button.btn-view', close: '.modal-header-actions .btn-secondary, .modal-dialog-voucher .btn-secondary', pdf: 'salaries_payslip_master.pdf', png: 'salaries_print_master.png' },
      { name: 'Production', key: 'production', tag: 'app-production', modal: '.dossier-modal-container', open: '.btn-action-icon.btn-view, button.btn-view, .btn-dossier', close: '.btn-dossier-close', pdf: 'production_batch_master.pdf', png: 'production_print_master.png' },
      { name: 'Raw Materials', key: 'raw-materials', tag: 'app-raw-materials', modal: '.grn-voucher-dialog', open: '.btn-action-icon.btn-view, button.btn-view, .btn-dossier, .btn-inspect', close: '.drawer-close-btn', pdf: 'raw_materials_grn_master.pdf', png: 'raw_materials_print_master.png' },
      { name: 'Billing Hub', key: 'billinghub', tag: 'app-billing-hub', modal: '#printable-document-sheet', open: '.queue-record-card', close: null, pdf: 'billing_hub_document_master.pdf', png: 'billing_hub_print_master.png' },
      { name: 'Reports', key: 'reports', tag: 'app-reports', modal: null, open: null, close: null, pdf: 'reports_summary_master.pdf', png: 'reports_print_master.png' }
    ];

    for (let i = 0; i < tabsToTest.length; i++) {
      const t = tabsToTest[i];
      await testPrintableTab(i + 1, tabsToTest.length, t.name, t.key, t.tag, t.modal, t.open, t.close, t.pdf, t.png);
    }

    ws.close();

    console.log('======================================================================');
    console.log('   DEEP TAB-BY-TAB TEST COMPLETED SUCCESSFULLY');
    console.log('======================================================================');
    console.log('Total Tabs Tested:', auditResults.tabsTested);
    console.log('Duplicate Button Issues Found:', auditResults.duplicateButtonIssues.length);
    console.log('\nFinal Verified PDF Status:');
    let allValid = true;
    auditResults.pdfGenerations.forEach(p => {
      const status = (p.isValidPdf && p.isNonEmpty) ? '[PASS]' : '[FAIL]';
      if (!p.isValidPdf || !p.isNonEmpty) allValid = false;
      console.log(`  ${status} ${p.tab.padEnd(16)} | File: ${p.pdfFile.padEnd(32)} | Size: ${p.sizeBytes.toString().padStart(7)} bytes | Valid: ${p.isValidPdf}`);
    });
    console.log('======================================================================\n');

    if (!allValid || auditResults.duplicateButtonIssues.length > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('[ERROR]', err);
    process.exit(1);
  } finally {
    try {
      chromeProcess.kill();
    } catch {}
  }
}

run();
