const fs = require('fs');
const path = require('path');

console.log('=== STARTING UNIVERSAL PRINT & POP-CARD UPGRADE ACROSS ALL TABS ===');

// 1. BANK COMPONENT
const bankPath = 'frontend/src/app/components/features/bank/bank.component.html';
if (fs.existsSync(bankPath)) {
  let html = fs.readFileSync(bankPath, 'utf8');

  // Suppress voucher-header in print
  html = html.replace('<div class="voucher-header">', '<div class="voucher-header no-print">');

  // Add official letterhead to voucher-body if not present
  if (!html.includes('print-official-letterhead') && html.includes('<div class="voucher-body">')) {
    const letterhead = `<div class="voucher-body">
      <!-- Official Corporate Print Letterhead -->
      <div class="print-official-letterhead">
        <div class="letterhead-brand">
          <img src="assets/logo.svg" alt="Futane Agro" class="letterhead-logo" height="46" style="height: 46px !important; width: auto !important; max-height: 46px !important; max-width: 150px !important; object-fit: contain !important; display: block !important;" (error)="$any($event.target).style.display='none'">
          <div>
            <h2 class="company-name">FUTANE AGRO INDUSTRIES PVT. LTD.</h2>
            <p class="company-sub">Industrial Packaging &amp; Agricultural Crates Treasury Division</p>
            <p class="company-tax">Gate No 144, Hadapsar Industrial Area, Pune - 411028 | GSTIN: 27AAACF2920A1ZX | State: 27 (Maharashtra)</p>
          </div>
        </div>
        <div class="letterhead-badge">
          <span class="challan-badge-title">TREASURY TRANSACTION VOUCHER</span>
          <span class="challan-badge-rule">Commercial Banking &amp; Audit Certified</span>
          <span class="challan-doc-no font-mono">#BNK-{{ formatTxnId(selectedTxnForView.id) }}</span>
        </div>
      </div>
      <div class="dossier-divider print-only-divider"></div>`;
    html = html.replace('<div class="voucher-body">', letterhead);
  }

  // Add seal to bank signoff
  const oldBankSig = `<div class="signoff-box">
          <div class="line"></div>
          <span>Authorized Signatory</span>
        </div>`;
  const newBankSig = `<div class="signoff-box official-seal-box">
          <div class="corporate-seal">
            <div class="seal-inner">
              <i class="bi bi-shield-check seal-icon"></i>
              <span class="seal-brand">FUTANE AGRO</span>
              <span class="seal-dept">TREASURY</span>
              <span class="seal-status">APPROVED</span>
            </div>
          </div>
          <div class="line"></div>
          <span>Authorized Signatory</span>
        </div>`;
  if (html.includes(oldBankSig)) {
    html = html.replace(oldBankSig, newBankSig);
  }

  fs.writeFileSync(bankPath, html, 'utf8');
  console.log('Updated bank.component.html');
}

// 2. PAYMENTS COMPONENT
const payPath = 'frontend/src/app/components/features/payments/payments.component.html';
if (fs.existsSync(payPath)) {
  let html = fs.readFileSync(payPath, 'utf8');

  // Add seal to 3rd box in voucher-signatures-row
  const oldPaySig = `<div class="sig-box">
          <div class="sig-line"></div>
          <span class="sig-title">Authorized Finance Signatory</span>
        </div>`;
  const newPaySig = `<div class="sig-box official-seal-box">
          <div class="corporate-seal">
            <div class="seal-inner">
              <i class="bi bi-shield-check seal-icon"></i>
              <span class="seal-brand">FUTANE AGRO</span>
              <span class="seal-dept">FINANCE</span>
              <span class="seal-status">APPROVED</span>
            </div>
          </div>
          <div class="sig-line"></div>
          <span class="sig-title">Authorized Finance Signatory</span>
        </div>`;
  if (html.includes(oldPaySig)) {
    html = html.replace(oldPaySig, newPaySig);
  }

  fs.writeFileSync(payPath, html, 'utf8');
  console.log('Updated payments.component.html');
}

// 3. TRANSPORTS COMPONENT
const trpPath = 'frontend/src/app/components/features/transports/transports.component.html';
if (fs.existsSync(trpPath)) {
  let html = fs.readFileSync(trpPath, 'utf8');

  const oldTrpBrand = `<div class="company-brand-group">
            <h2 class="company-name">FUTANE AGRO PRODUCTS PVT. LTD.</h2>
            <p class="company-address">Plot No. E-24, MIDC Kagal - Hatkanangale, Kolhapur, Maharashtra - 416236</p>
            <p class="company-tax font-mono">GSTIN: 27AABCF1234F1Z8 | Contact: logistics@futaneagro.com</p>
          </div>`;
  const newTrpBrand = `<div class="company-brand-group d-flex align-items-center gap-3">
            <img src="assets/logo.svg" alt="Futane Agro" class="letterhead-logo" height="46" style="height: 46px !important; width: auto !important; max-height: 46px !important; max-width: 150px !important; object-fit: contain !important; display: block !important;" (error)="$any($event.target).style.display='none'">
            <div>
              <h2 class="company-name" style="margin: 0; font-size: 18px; font-weight: 800; color: #065F46;">FUTANE AGRO INDUSTRIES PVT. LTD.</h2>
              <p class="company-address" style="margin: 2px 0; font-size: 11px; color: #475569;">Industrial Packaging &amp; Agricultural Crates Logistics Division</p>
              <p class="company-tax font-mono" style="margin: 0; font-size: 9.5px; color: #64748b;">Gate No 144, Hadapsar Industrial Area, Pune - 411028 | GSTIN: 27AAACF2920A1ZX | State: 27 (Maharashtra)</p>
            </div>
          </div>`;
  if (html.includes(oldTrpBrand)) {
    html = html.replace(oldTrpBrand, newTrpBrand);
  }

  // Ensure corporate seal
  const oldTrpSig = `<div class="signoff-box">
            <div class="sign-line"></div>
            <div class="sign-label">Authorized Signatory / Manager</div>
          </div>`;
  const newTrpSig = `<div class="signoff-box official-seal-box">
            <div class="corporate-seal">
              <div class="seal-inner">
                <i class="bi bi-shield-check seal-icon"></i>
                <span class="seal-brand">FUTANE AGRO</span>
                <span class="seal-dept">LOGISTICS</span>
                <span class="seal-status">APPROVED</span>
              </div>
            </div>
            <div class="sign-line"></div>
            <div class="sign-label">Authorized Signatory / Manager</div>
          </div>`;
  if (html.includes(oldTrpSig)) {
    html = html.replace(oldTrpSig, newTrpSig);
  }

  fs.writeFileSync(trpPath, html, 'utf8');
  console.log('Updated transports.component.html');
}

// 4. SALARIES COMPONENT
const salPath = 'frontend/src/app/components/features/salaries/salaries.component.html';
if (fs.existsSync(salPath)) {
  let html = fs.readFileSync(salPath, 'utf8');

  const oldSalBrand = `<div class="company-brand">
            <h2 class="company-name">Futane Agro Products Pvt. Ltd.</h2>
            <p class="company-address">Plot No. E-24, Kagal MIDC, Kolhapur, Maharashtra — 416236</p>
            <p class="company-contact">Phone: +91 98220 12345 | GSTIN: 27AABCF1234F1Z8</p>
          </div>`;
  const newSalBrand = `<div class="company-brand d-flex align-items-center gap-3">
            <img src="assets/logo.svg" alt="Futane Agro" class="letterhead-logo" height="46" style="height: 46px !important; width: auto !important; max-height: 46px !important; max-width: 150px !important; object-fit: contain !important; display: block !important;" (error)="$any($event.target).style.display='none'">
            <div>
              <h2 class="company-name" style="margin: 0; font-size: 18px; font-weight: 800; color: #065F46;">FUTANE AGRO INDUSTRIES PVT. LTD.</h2>
              <p class="company-address" style="margin: 2px 0; font-size: 11px; color: #475569;">Industrial Packaging &amp; Agricultural Crates Corporate Accounts Division</p>
              <p class="company-contact font-mono" style="margin: 0; font-size: 9.5px; color: #64748b;">Gate No 144, Hadapsar Industrial Area, Pune - 411028 | GSTIN: 27AAACF2920A1ZX | State: 27 (Maharashtra)</p>
            </div>
          </div>`;
  if (html.includes(oldSalBrand)) {
    html = html.replace(oldSalBrand, newSalBrand);
  }

  // Ensure corporate seal
  const oldSalSig = `<div class="signoff-box">
            <div class="signoff-line"></div>
            <span class="signoff-label">Staff Signature / Receiver</span>
          </div>`;
  const newSalSig = `<div class="signoff-box official-seal-box">
            <div class="corporate-seal">
              <div class="seal-inner">
                <i class="bi bi-shield-check seal-icon"></i>
                <span class="seal-brand">FUTANE AGRO</span>
                <span class="seal-dept">PAYROLL</span>
                <span class="seal-status">APPROVED</span>
              </div>
            </div>
            <div class="signoff-line"></div>
            <span class="signoff-label">Authorized Signatory / Receiver</span>
          </div>`;
  if (html.includes(oldSalSig)) {
    html = html.replace(oldSalSig, newSalSig);
  }

  fs.writeFileSync(salPath, html, 'utf8');
  console.log('Updated salaries.component.html');
}

// 5. RAW MATERIALS COMPONENT
const rmPath = 'frontend/src/app/components/features/raw-materials/raw-materials.component.html';
if (fs.existsSync(rmPath)) {
  let html = fs.readFileSync(rmPath, 'utf8');

  // Shorten raw UUID in letterhead badge
  html = html.replace(
    'GRN-RM-{{ selectedMaterialForInspection.rawMaterialId || selectedMaterialForInspection.id }}',
    '#GRN-{{ (selectedMaterialForInspection.rawMaterialId || selectedMaterialForInspection.id || \'\').length > 8 ? (selectedMaterialForInspection.rawMaterialId || selectedMaterialForInspection.id).substring(0, 8).toUpperCase() : (selectedMaterialForInspection.rawMaterialId || selectedMaterialForInspection.id) }}'
  );

  // Shorten raw UUID in voucher ref meta item
  html = html.replace(
    'GRN-RM-{{ selectedMaterialForInspection.rawMaterialId || selectedMaterialForInspection.id }}',
    '#GRN-{{ (selectedMaterialForInspection.rawMaterialId || selectedMaterialForInspection.id || \'\').length > 8 ? (selectedMaterialForInspection.rawMaterialId || selectedMaterialForInspection.id).substring(0, 8).toUpperCase() : (selectedMaterialForInspection.rawMaterialId || selectedMaterialForInspection.id) }}'
  );

  fs.writeFileSync(rmPath, html, 'utf8');
  console.log('Updated raw-materials.component.html');
}

// 6. PARTY COMPONENT
const partyPath = 'frontend/src/app/components/features/party/party.component.html';
if (fs.existsSync(partyPath)) {
  let html = fs.readFileSync(partyPath, 'utf8');

  // Replace official-stamp-seal with standard corporate seal
  const oldPartySeal = `<div class="official-stamp-seal">
            <i class="bi bi-patch-check-fill text-success me-1"></i>
            <div class="stamp-details">
              <span class="stamp-company">FUTANE AGRO ERP</span>
              <span class="stamp-verified">OFFICIAL COMMERCIAL AUDIT SEAL</span>
            </div>
          </div>`;
  const newPartySeal = `<div class="corporate-seal">
            <div class="seal-inner">
              <i class="bi bi-shield-check seal-icon"></i>
              <span class="seal-brand">FUTANE AGRO</span>
              <span class="seal-dept">COMMERCIAL</span>
              <span class="seal-status">APPROVED</span>
            </div>
          </div>`;
  if (html.includes(oldPartySeal)) {
    html = html.replace(oldPartySeal, newPartySeal);
  }

  fs.writeFileSync(partyPath, html, 'utf8');
  console.log('Updated party.component.html');
}

// 7. PRODUCTION COMPONENT
const prodPath = 'frontend/src/app/components/features/production/production.component.html';
if (fs.existsSync(prodPath)) {
  let html = fs.readFileSync(prodPath, 'utf8');

  const oldProdSeal = `<div class="official-stamp-seal">
            <i class="bi bi-patch-check-fill text-primary"></i>
            <div class="stamp-text">
              <span class="stamp-brand">FUTANE AGRO</span>
              <span class="stamp-auth">QUALITY ASSURED</span>
              <span class="stamp-batch font-mono">BATCH #{{ selectedPpdForDossier.id }}</span>
            </div>
          </div>`;
  const newProdSeal = `<div class="corporate-seal">
            <div class="seal-inner">
              <i class="bi bi-shield-check seal-icon"></i>
              <span class="seal-brand">FUTANE AGRO</span>
              <span class="seal-dept">QA INSPECTION</span>
              <span class="seal-status">PASSED</span>
            </div>
          </div>`;
  if (html.includes(oldProdSeal)) {
    html = html.replace(oldProdSeal, newProdSeal);
  }

  fs.writeFileSync(prodPath, html, 'utf8');
  console.log('Updated production.component.html');
}

console.log('=== SOURCE COMPONENT TEMPLATES UPDATED ===');
