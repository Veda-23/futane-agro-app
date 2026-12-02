const path = require('path');
const fs = require('fs');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/2557b935-b931-43d0-8dde-23906e583f59';
const PDF_SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'pdf_devanagari_verification');
if (!fs.existsSync(PDF_SCREENSHOT_DIR)) {
  fs.mkdirSync(PDF_SCREENSHOT_DIR, { recursive: true });
}

(async () => {
  console.log('--- Authenticating with Backend API for PDF Devanagari Verification ---');
  let authData;
  try {
    const res = await fetch('http://127.0.0.1:8081/api/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'SUPER_ADMIN', password: 'superadmin123' })
    });
    authData = await res.json();
    console.log('Backend Auth OK.');
  } catch (err) {
    console.error('Failed to log in to backend API:', err);
    process.exit(1);
  }

  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });

  await context.addInitScript((data) => {
    sessionStorage.setItem('jwtToken', data.token);
    sessionStorage.setItem('user', JSON.stringify(data));
    localStorage.setItem('jwtToken', data.token);
    localStorage.setItem('user', JSON.stringify(data));
    localStorage.setItem('erp_lang', 'mr');
    sessionStorage.setItem('activeTab', 'billinghub');
    document.cookie = `erp_session_cookie=${data.token}; path=/; SameSite=Strict`;
  }, authData);

  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2000);

  const pdfAuditResults = [];

  console.log('Navigating to Billing Hub / Document Center...');
  const billingTab = page.locator('[data-tab="billinghub"]').first();
  if (await billingTab.count()) {
    await billingTab.click({ force: true });
    await page.waitForTimeout(1200);

    const docTypes = [
      { id: 'tax-invoice', title: 'Tax Invoice (कर इनव्हॉइस)', buttonText: 'Tax Invoice' },
      { id: 'delivery-challan', title: 'Delivery Challan (डिलिवरी चालान)', buttonText: 'Challan' },
      { id: 'payment-receipt', title: 'Payment Receipt (पावती)', buttonText: 'Receipt' },
      { id: 'salary-slip', title: 'Salary Pay Slip (पगार पत्रक)', buttonText: 'Salary Slip' }
    ];

    for (const doc of docTypes) {
      console.log(`Verifying PDF layout for: ${doc.title}...`);
      
      const docBtn = page.locator(`button.cat-pill:has-text("${doc.buttonText}")`).first();
      if (await docBtn.count()) {
        await docBtn.click({ force: true });
        await page.waitForTimeout(800);
      }

      const sheet = page.locator('#printable-document-sheet').first();
      const snapPath = path.join(PDF_SCREENSHOT_DIR, `pdf_${doc.id}_mr.png`);
      
      if (await sheet.count()) {
        await sheet.screenshot({ path: snapPath });
        console.log(`Captured PDF sheet snapshot: pdf_${doc.id}_mr.png`);
      } else {
        await page.screenshot({ path: snapPath });
      }

      const textAnalysis = await page.evaluate(() => {
        const docSheet = document.querySelector('#printable-document-sheet') || document.body;
        const text = docSheet.innerText || '';
        const hasDevanagari = /[\u0900-\u097F]/.test(text);
        const hasTofuBlocks = text.includes('\uFFFD') || text.includes('???');
        const computedFont = window.getComputedStyle(docSheet).fontFamily;
        return {
          hasDevanagari,
          hasTofuBlocks,
          computedFont,
          sample: text.substring(0, 100).replace(/\n/g, ' ')
        };
      });

      pdfAuditResults.push({
        document: doc.title,
        lang: 'mr',
        status: (!textAnalysis.hasTofuBlocks) ? 'PASS' : 'FAIL',
        hasDevanagari: textAnalysis.hasDevanagari,
        hasTofuBlocks: textAnalysis.hasTofuBlocks,
        fontFamily: textAnalysis.computedFont,
        sample: textAnalysis.sample,
        screenshot: snapPath
      });
    }
  }

  await context.close();
  await browser.close();

  const outPath = path.resolve('scripts/testing/pdf_devanagari_results.json');
  fs.writeFileSync(outPath, JSON.stringify(pdfAuditResults, null, 2));
  console.log('\n======================================================');
  console.log(`PDF DEVANAGARI AUDIT COMPLETE. Items: ${pdfAuditResults.length}`);
  console.log(JSON.stringify(pdfAuditResults, null, 2));
})();
