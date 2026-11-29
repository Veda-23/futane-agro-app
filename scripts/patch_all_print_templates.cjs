const fs = require('fs');
const path = require('path');

console.log('=== PATCHING TEMPLATES FOR UNIVERSAL PRINT & POP-CARD STANDARDS ===');

// 1. VENDORS
const vendorsPath = 'frontend/src/app/components/features/vendors/vendors.component.html';
if (fs.existsSync(vendorsPath)) {
  let html = fs.readFileSync(vendorsPath, 'utf8');
  // Ensure dossier-header-bar has no-print
  html = html.replace('<div class="dossier-header-bar">', '<div class="dossier-header-bar no-print">');
  // Clean up long UUID display
  html = html.replace(/#VND-\{\{\s*selectedVendorForDossier\.vendorId \|\| selectedVendorForDossier\.id\s*\}\}/g, 
    '#VND-{{ selectedVendorForDossier.vendorId || (selectedVendorForDossier.id && selectedVendorForDossier.id.length > 8 ? selectedVendorForDossier.id.substring(0, 8).toUpperCase() : selectedVendorForDossier.id) }}');
  fs.writeFileSync(vendorsPath, html, 'utf8');
  console.log('Updated vendors.component.html');
}

// 2. TRANSPORTS
const transportsPath = 'frontend/src/app/components/features/transports/transports.component.html';
if (fs.existsSync(transportsPath)) {
  let html = fs.readFileSync(transportsPath, 'utf8');
  // Upgrade slip-signoff-grid to include corporate seal
  const targetSignoff = `<div class="signoff-box">
            <div class="sign-line"></div>
            <div class="sign-label">Authorized Signatory / Manager</div>
          </div>`;
  const replacementSignoff = `<div class="signoff-box official-seal-box">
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
  if (html.includes(targetSignoff)) {
    html = html.replace(targetSignoff, replacementSignoff);
  }

  // Enhance company-brand-group in slip-header-block with logo
  const oldBrand = `<div class="company-brand-group">
            <h2 class="company-name">FUTANE AGRO PRODUCTS PVT. LTD.</h2>
            <p class="company-address">Plot No. E-24, MIDC Kagal - Hatkanangale, Kolhapur, Maharashtra - 416236</p>
            <p class="company-tax font-mono">GSTIN: 27AABCF1234F1Z8 | Contact: logistics@futaneagro.com</p>
          </div>`;
  const newBrand = `<div class="company-brand-group d-flex align-items-center gap-3">
            <img src="assets/logo.svg" alt="Futane Agro" class="letterhead-logo" height="46" style="height: 46px !important; width: auto !important; max-height: 46px !important; max-width: 150px !important; object-fit: contain !important; display: block !important;" (error)="$any($event.target).style.display='none'">
            <div>
              <h2 class="company-name" style="margin: 0; font-size: 18px; font-weight: 800; color: #065F46;">FUTANE AGRO INDUSTRIES PVT. LTD.</h2>
              <p class="company-address" style="margin: 2px 0; font-size: 11px; color: #475569;">Industrial Packaging &amp; Agricultural Crates Logistics Division</p>
              <p class="company-tax font-mono" style="margin: 0; font-size: 9.5px; color: #64748b;">Gate No 144, Hadapsar Industrial Area, Pune - 411028 | GSTIN: 27AAACF2920A1ZX | State: 27 (Maharashtra)</p>
            </div>
          </div>`;
  if (html.includes(oldBrand)) {
    html = html.replace(oldBrand, newBrand);
  }
  fs.writeFileSync(transportsPath, html, 'utf8');
  console.log('Updated transports.component.html');
}

// 3. RAW MATERIALS
const rmPath = 'frontend/src/app/components/features/raw-materials/raw-materials.component.html';
if (fs.existsSync(rmPath)) {
  let html = fs.readFileSync(rmPath, 'utf8');
  // Ensure grn-voucher-header has no-print
  html = html.replace('<div class="grn-voucher-header">', '<div class="grn-voucher-header no-print">');

  // Insert official letterhead at the top of grn-voucher-body
  const targetBodyStart = `<div class="grn-voucher-body" *ngIf="selectedMaterialForInspection">`;
  const letterheadBlock = `<div class="grn-voucher-body" *ngIf="selectedMaterialForInspection">
        <!-- Official Corporate Print Letterhead -->
        <div class="print-official-letterhead">
          <div class="letterhead-brand">
            <img src="assets/logo.svg" alt="Futane Agro" class="letterhead-logo" height="46" style="height: 46px !important; width: auto !important; max-height: 46px !important; max-width: 150px !important; object-fit: contain !important; display: block !important;" (error)="$any($event.target).style.display='none'">
            <div>
              <h2 class="company-name">FUTANE AGRO INDUSTRIES PVT. LTD.</h2>
              <p class="company-sub">Industrial Packaging &amp; Agricultural Crates Manufacturing Division</p>
              <p class="company-tax">Gate No 144, Hadapsar Industrial Area, Pune - 411028 | GSTIN: 27AAACF2920A1ZX | State: 27 (Maharashtra)</p>
            </div>
          </div>
          <div class="letterhead-badge">
            <span class="challan-badge-title">GOODS RECEIPT NOTE (GRN)</span>
            <span class="challan-badge-rule">Quality &amp; Weight Verification</span>
            <span class="challan-doc-no font-mono">GRN-RM-{{ selectedMaterialForInspection.rawMaterialId || selectedMaterialForInspection.id }}</span>
          </div>
        </div>
        <div class="dossier-divider print-only-divider"></div>`;
  if (!html.includes('print-official-letterhead') && html.includes(targetBodyStart)) {
    html = html.replace(targetBodyStart, letterheadBlock);
  }

  // Add corporate seal to 3rd signature box
  const oldSig = `<div class="sig-box">
            <div class="sig-line"></div>
            <span>Plant Commercial Manager</span>
          </div>`;
  const newSig = `<div class="sig-box official-seal-box">
            <div class="corporate-seal">
              <div class="seal-inner">
                <i class="bi bi-shield-check seal-icon"></i>
                <span class="seal-brand">FUTANE AGRO</span>
                <span class="seal-dept">QUALITY &amp; GRN</span>
                <span class="seal-status">APPROVED</span>
              </div>
            </div>
            <div class="sig-line"></div>
            <span>Plant Commercial Manager</span>
          </div>`;
  if (html.includes(oldSig)) {
    html = html.replace(oldSig, newSig);
  }
  fs.writeFileSync(rmPath, html, 'utf8');
  console.log('Updated raw-materials.component.html');
}

// 4. INVOICES
const invPath = 'frontend/src/app/components/features/invoices/invoices.component.html';
if (fs.existsSync(invPath)) {
  let html = fs.readFileSync(invPath, 'utf8');
  // Add seal into invoice signatory box
  const oldInvSig = `<div class="invoice-signatory-wrap">
          <div class="signatory-box">
            <span>For FUTANE AGRO INDUSTRIES PVT. LTD.</span>
            <div class="signatory-line">Authorized Signatory</div>
          </div>
        </div>`;
  const newInvSig = `<div class="invoice-signatory-wrap">
          <div class="signatory-box">
            <div class="corporate-seal">
              <div class="seal-inner">
                <i class="bi bi-shield-check seal-icon"></i>
                <span class="seal-brand">FUTANE AGRO</span>
                <span class="seal-dept">COMMERCIAL</span>
                <span class="seal-status">APPROVED</span>
              </div>
            </div>
            <span>For FUTANE AGRO INDUSTRIES PVT. LTD.</span>
            <div class="signatory-line">Authorized Signatory</div>
          </div>
        </div>`;
  if (html.includes(oldInvSig)) {
    html = html.replace(oldInvSig, newInvSig);
    fs.writeFileSync(invPath, html, 'utf8');
    console.log('Updated invoices.component.html');
  }
}

// 5. PRODUCTION
const prodPath = 'frontend/src/app/components/features/production/production.component.html';
if (fs.existsSync(prodPath)) {
  let html = fs.readFileSync(prodPath, 'utf8');
  html = html.replace('<div class="dossier-header-bar">', '<div class="dossier-header-bar no-print">');
  html = html.replace('<div class="dossier-footer-bar">', '<div class="dossier-footer-bar no-print">');
  
  // Add seal into production signatures
  const oldProdSig = `<div class="sig-column text-end">
            <div class="sig-line"></div>
            <span class="sig-title">Plant Commercial Manager</span>
            <span class="sig-subtitle">Authorized Factory Signatory</span>
          </div>`;
  const newProdSig = `<div class="sig-column text-end official-seal-box">
            <div class="corporate-seal" style="margin-left: auto; margin-right: 20px;">
              <div class="seal-inner">
                <i class="bi bi-shield-check seal-icon"></i>
                <span class="seal-brand">FUTANE AGRO</span>
                <span class="seal-dept">PRODUCTION</span>
                <span class="seal-status">APPROVED</span>
              </div>
            </div>
            <div class="sig-line"></div>
            <span class="sig-title">Plant Commercial Manager</span>
            <span class="sig-subtitle">Authorized Factory Signatory</span>
          </div>`;
  if (html.includes(oldProdSig)) {
    html = html.replace(oldProdSig, newProdSig);
  }
  fs.writeFileSync(prodPath, html, 'utf8');
  console.log('Updated production.component.html');
}

// 6. SALARIES
const salPath = 'frontend/src/app/components/features/salaries/salaries.component.html';
if (fs.existsSync(salPath)) {
  let html = fs.readFileSync(salPath, 'utf8');
  const oldSalSig = `<div class="signoff-box">
            <div class="signoff-line"></div>
            <span class="signoff-label">Staff Signature / Receiver</span>
          </div>`;
  const newSalSig = `<div class="signoff-box official-seal-box">
            <div class="corporate-seal">
              <div class="seal-inner">
                <i class="bi bi-shield-check seal-icon"></i>
                <span class="seal-brand">FUTANE AGRO</span>
                <span class="seal-dept">ACCOUNTS</span>
                <span class="seal-status">APPROVED</span>
              </div>
            </div>
            <div class="signoff-line"></div>
            <span class="signoff-label">Authorized Signatory / Receiver</span>
          </div>`;
  if (html.includes(oldSalSig)) {
    html = html.replace(oldSalSig, newSalSig);
    fs.writeFileSync(salPath, html, 'utf8');
    console.log('Updated salaries.component.html');
  }
}

console.log('=== TEMPLATE PATCHES COMPLETE ===');
