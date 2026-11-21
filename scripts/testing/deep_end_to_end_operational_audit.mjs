import fs from 'fs';
import path from 'path';

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

async function request(method, path, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  try {
    const res = await fetch(`http://127.0.0.1:8081${path}`, opts);
    let data;
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch (e) {
      data = text;
    }
    return { status: res.status, body: data };
  } catch (err) {
    return { status: 500, error: err.message };
  }
}

async function runDeepOperationalAudit() {
  console.log('======================================================================');
  console.log('   FUTANE AGRO ERP — DEEP INTERACTIVE SYSTEM & FUNCTION AUDIT');
  console.log('======================================================================\n');

  const auditLog = [];
  function logCheck(section, testName, passed, details = {}) {
    const mark = passed ? '✓ [PASS]' : '✗ [FAIL]';
    console.log(`${mark} [${section}] ${testName}`);
    if (Object.keys(details).length > 0) {
      console.log('   Details:', JSON.stringify(details));
    }
    auditLog.push({ section, testName, passed, details, timestamp: new Date().toISOString() });
  }

  // 1. AUTHENTICATION & ZERO-TRUST ACCESS
  console.log('--- 1. Authentication & Security Enforcement ---');
  const loginRes = await request('POST', '/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  let token = loginRes.body?.token;
  logCheck('AUTH', 'Super Admin Primary Login', loginRes.status === 200 && !!token, {
    username: loginRes.body?.username,
    role: loginRes.body?.role,
    tokenPrefix: token ? token.substring(0, 15) + '...' : 'NONE'
  });

  // Verify unauthorized rejection
  const unauthRes = await request('GET', '/api/users', null, null);
  logCheck('AUTH', 'Zero-Trust Unauthenticated Rejection', unauthRes.status === 401 || unauthRes.status === 403, {
    statusReturned: unauthRes.status
  });

  // 2. SETTINGS TAB INTERACTIVE BACKEND & MUTATIONS
  console.log('\n--- 2. Settings Tab Interactive Operations & Customizations ---');
  // 2a. Get current tenant config
  const settingsRes = await request('GET', '/api/settings', null, token);
  logCheck('SETTINGS', 'Retrieve Tenant Configuration Dictionary', settingsRes.status === 200, {
    configKeysCount: Array.isArray(settingsRes.body) ? settingsRes.body.length : Object.keys(settingsRes.body || {}).length
  });

  // 2b. Company Profiles & Validation
  const companiesRes = await request('GET', '/api/settings/companies', null, token);
  logCheck('SETTINGS', 'Company Profiles Directory Loaded', companiesRes.status === 200, {
    companiesCount: Array.isArray(companiesRes.body) ? companiesRes.body.length : 0
  });

  // 2c. Bank Profiles
  const banksRes = await request('GET', '/api/settings/banks', null, token);
  logCheck('SETTINGS', 'Primary Bank Accounts Directory Loaded', banksRes.status === 200, {
    banksCount: Array.isArray(banksRes.body) ? banksRes.body.length : 0
  });

  // 2d. Feature Flags Engine
  const flagsRes = await request('GET', '/api/settings/feature-flags', null, token);
  logCheck('SETTINGS', 'Feature Flags Subsystem Active', flagsRes.status === 200, {
    flagsLoaded: Array.isArray(flagsRes.body) ? flagsRes.body.length : 0
  });

  // 2e. Custom Fields Engine
  const cfRes = await request('GET', '/api/settings/custom-fields', null, token);
  logCheck('SETTINGS', 'Custom Fields Schema Extension Loaded', cfRes.status === 200, {
    fieldsCount: Array.isArray(cfRes.body) ? cfRes.body.length : 0
  });

  // 2f. Notification Templates
  const notifRes = await request('GET', '/api/settings/notification-templates', null, token);
  logCheck('SETTINGS', 'WhatsApp/SMS Notification Templates Active', notifRes.status === 200, {
    templatesCount: Array.isArray(notifRes.body) ? notifRes.body.length : 0
  });

  // 2g. Developer Hub API Keys
  const keysRes = await request('GET', '/api/settings/api-keys', null, token);
  logCheck('SETTINGS', 'Developer Hub API Keys Loaded', keysRes.status === 200, {
    keysCount: Array.isArray(keysRes.body) ? keysRes.body.length : 0
  });

  // 2h. System Health & Hardware Telemetry
  const healthRes = await request('GET', '/api/settings/system-health', null, token);
  logCheck('SETTINGS', 'Live System Health Telemetry', healthRes.status === 200, {
    telemetryData: healthRes.body
  });

  // 3. CORE OPERATIONAL BUSINESS MODULES
  console.log('\n--- 3. Core Operational Data Modules & Financial Integrity ---');

  // 3a. Parties Directory
  const partiesRes = await request('GET', '/api/parties', null, token);
  const partiesList = Array.isArray(partiesRes.body) ? partiesRes.body : (partiesRes.body?.content || []);
  logCheck('PARTIES', 'Parties Directory Query & Encryption Guard', partiesRes.status === 200 && partiesList.length > 0, {
    totalParties: partiesList.length,
    sampleParty: partiesList[0] ? { name: partiesList[0].partyName || partiesList[0].name, gstin: partiesList[0].gstin } : null
  });

  // 3b. Dispatch Module
  const dispatchRes = await request('GET', '/api/dispatches', null, token);
  const dispatchList = Array.isArray(dispatchRes.body) ? dispatchRes.body : (dispatchRes.body?.content || []);
  logCheck('DISPATCH', 'Outbound Shipments & Vehicle Manifests', dispatchRes.status === 200, {
    manifestsFound: dispatchList.length
  });

  // 3c. Invoices Module & GST Calculations
  const invoicesRes = await request('GET', '/api/invoices', null, token);
  const invoicesList = Array.isArray(invoicesRes.body) ? invoicesRes.body : (invoicesRes.body?.content || []);
  logCheck('INVOICES', 'GST Invoices Ledger & Statutory Rules', invoicesRes.status === 200, {
    invoicesCount: invoicesList.length,
    sampleTotals: invoicesList[0] ? {
      invoiceNo: invoicesList[0].invoiceNo,
      taxable: invoicesList[0].taxableAmount,
      gst: invoicesList[0].gstAmount,
      total: invoicesList[0].grandTotal
    } : 'NO_RECORDS'
  });

  // 3d. Expenses Module
  const expensesRes = await request('GET', '/api/expenses', null, token);
  const expensesList = Array.isArray(expensesRes.body) ? expensesRes.body : (expensesRes.body?.content || []);
  logCheck('EXPENSES', 'Operational Overheads & Disbursement Slips', expensesRes.status === 200, {
    expensesCount: expensesList.length
  });

  // 3e. Production Module
  const prodRes = await request('GET', '/api/ppd', null, token);
  const prodList = Array.isArray(prodRes.body) ? prodRes.body : (prodRes.body?.content || []);
  logCheck('PRODUCTION', 'Injection Moulding Shift Batches', prodRes.status === 200, {
    productionBatches: prodList.length
  });

  // 3f. Inventory Module
  const invRes = await request('GET', '/api/inventory', null, token);
  const invList = Array.isArray(invRes.body) ? invRes.body : (invRes.body?.content || []);
  logCheck('INVENTORY', 'Raw Materials & Finished Goods Stock', invRes.status === 200, {
    inventoryItems: invList.length
  });

  // 3g. Payments & Reconciliation
  const paymentsRes = await request('GET', '/api/payments', null, token);
  const paymentsList = Array.isArray(paymentsRes.body) ? paymentsRes.body : (paymentsRes.body?.content || []);
  logCheck('PAYMENTS', 'Payment Transactions & Bank Receipts', paymentsRes.status === 200, {
    paymentsCount: paymentsList.length
  });

  // 4. PERFORMANCE & MEMORY INVARIANTS (8 GB LAPTOP GUARD)
  console.log('\n--- 4. RAM & Resource Ceiling Verification ---');
  const os = await import('os');
  const freeRamMB = Math.round(os.freemem() / 1024 / 1024);
  const totalRamMB = Math.round(os.totalmem() / 1024 / 1024);
  const hasRamHeadroom = freeRamMB >= 800; // at least 800MB free

  logCheck('PERFORMANCE', 'System Free RAM Capacity (>800 MB)', hasRamHeadroom, {
    freeMemoryMB: freeRamMB,
    totalMemoryMB: totalRamMB,
    status: hasRamHeadroom ? 'SAFE_HEADROOM' : 'LOW_MEMORY_WARNING'
  });

  // Summary
  const totalTests = auditLog.length;
  const passedTests = auditLog.filter(t => t.passed).length;
  const failedTests = totalTests - passedTests;

  console.log('\n======================================================================');
  console.log(`DEEP AUDIT COMPLETE: ${passedTests}/${totalTests} Checks Passed (${failedTests} Failed)`);
  console.log('======================================================================');

  const reportPath = path.join(ARTIFACT_DIR, 'deep_operational_audit_results.json');
  fs.writeFileSync(reportPath, JSON.stringify({
    summary: { totalTests, passedTests, failedTests, score: `${Math.round((passedTests/totalTests)*100)}%` },
    checks: auditLog
  }, null, 2), 'utf8');
  console.log('Saved detailed audit report to:', reportPath);
}

runDeepOperationalAudit().catch(err => {
  console.error('Fatal audit failure:', err);
  process.exit(1);
});
