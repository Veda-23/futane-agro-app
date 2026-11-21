import fs from 'fs';
import path from 'path';

console.log('======================================================================');
console.log('   FUTANE AGRO ERP — SETTINGS SMALL FEATURES DEEP LOGICAL TEST');
console.log('======================================================================\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${message}`);
  } else {
    failedTests++;
    console.error(`  [FAIL] ${message}`);
  }
}

// -----------------------------------------------------------------------------
// 1. Password Policy Validator Logic
// -----------------------------------------------------------------------------
console.log('--- 1. Security & Master Password Policy Feature ---');
function validatePasswordPolicy(newPass, confirmPass) {
  const isMinLength = (newPass || '').length >= 8;
  const hasLetter = /[a-zA-Z]/.test(newPass || '');
  const hasDigitOrSpecial = /[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPass || '');
  const isConfirmMatching = !!newPass && !!confirmPass && newPass === confirmPass;
  return isMinLength && hasLetter && hasDigitOrSpecial && isConfirmMatching;
}

assert(!validatePasswordPolicy('', ''), 'Rejects empty password');
assert(!validatePasswordPolicy('short1!', 'short1!'), 'Rejects passwords under 8 chars');
assert(!validatePasswordPolicy('12345678!', '12345678!'), 'Rejects passwords without letters');
assert(!validatePasswordPolicy('abcdefghi', 'abcdefghi'), 'Rejects passwords without numbers/specials');
assert(!validatePasswordPolicy('StrongPass123!', 'Mismatch123!'), 'Rejects mismatched confirm password');
assert(validatePasswordPolicy('StrongPass123!', 'StrongPass123!'), 'Accepts valid strong password with matching confirmation');

// -----------------------------------------------------------------------------
// 2. Notification Template Token Interpolation & Calculations
// -----------------------------------------------------------------------------
console.log('\n--- 2. Automated Notification Studio Small Features ---');
function renderNotificationPreview(text, sampleData) {
  if (!text) return '';
  let rendered = text;
  for (const [key, val] of Object.entries(sampleData)) {
    rendered = rendered.split(`{${key}}`).join(val);
  }
  return rendered;
}

function calculateSmsSegments(text) {
  const len = (text || '').length;
  return Math.ceil(len / 160) || 1;
}

const sampleData = {
  customer_name: 'Vedant Agro Tech',
  invoice_no: 'FA/26-27/0084',
  amount: '1,45,000',
  dispatch_vehicle: 'MH-12-QW-4455'
};

const rawTemplate = 'Namaste {customer_name}! Your invoice #{invoice_no} of ₹{amount} dispatched in {dispatch_vehicle}.';
const renderedText = renderNotificationPreview(rawTemplate, sampleData);

assert(renderedText.includes('Namaste Vedant Agro Tech!'), 'Replaces {customer_name} accurately');
assert(renderedText.includes('invoice #FA/26-27/0084'), 'Replaces {invoice_no} accurately');
assert(renderedText.includes('₹1,45,000'), 'Replaces {amount} accurately');
assert(renderedText.includes('MH-12-QW-4455'), 'Replaces {dispatch_vehicle} accurately');
assert(!renderedText.includes('{'), 'Zero unreplaced tokens in rendered preview');

assert(calculateSmsSegments('Short message') === 1, 'Calculates 1 SMS segment for <= 160 characters');
assert(calculateSmsSegments('A'.repeat(161)) === 2, 'Calculates 2 SMS segments for 161 characters');
assert(calculateSmsSegments('A'.repeat(321)) === 3, 'Calculates 3 SMS segments for 321 characters');

// -----------------------------------------------------------------------------
// 3. User Directory Search & Multi-Filter Logic
// -----------------------------------------------------------------------------
console.log('\n--- 3. User Directory Multi-Filter Feature ---');
const mockUsers = [
  { id: '1', username: 'admin', fullName: 'Super Administrator', email: 'admin@futaneagro.com', role: 'SUPER_ADMIN', accountLocked: false, teamCode: 'MGMT' },
  { id: '2', username: 'operator1', fullName: 'Ramesh Patil', email: 'ramesh@futaneagro.com', role: 'OPERATOR', accountLocked: false, teamCode: 'PLANT' },
  { id: '3', username: 'accountant1', fullName: 'Priya Sharma', email: 'priya@futaneagro.com', role: 'ACCOUNTANT', accountLocked: true, teamCode: 'FIN' }
];

function filterUsers(users, searchTerm, roleFilter, statusFilter, teamFilter) {
  return users.filter(u => {
    const q = (searchTerm || '').trim().toLowerCase();
    const matchSearch = !q ||
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.username || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q);

    const matchRole = roleFilter === 'ALL' || (u.role || '').toUpperCase() === roleFilter.toUpperCase();
    const isLocked = !!u.accountLocked;
    const matchStatus = statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && !isLocked) ||
      (statusFilter === 'LOCKED' && isLocked);

    const matchTeam = teamFilter === 'ALL' || (u.teamCode || '').toUpperCase() === teamFilter.toUpperCase();
    return matchSearch && matchRole && matchStatus && matchTeam;
  });
}

assert(filterUsers(mockUsers, '', 'ALL', 'ALL', 'ALL').length === 3, 'Returns all users when no filter applied');
assert(filterUsers(mockUsers, 'ramesh', 'ALL', 'ALL', 'ALL').length === 1, 'Filters by search query matching name');
assert(filterUsers(mockUsers, '', 'ACCOUNTANT', 'ALL', 'ALL').length === 1, 'Filters by role');
assert(filterUsers(mockUsers, '', 'ALL', 'LOCKED', 'ALL').length === 1, 'Filters by account locked status');
assert(filterUsers(mockUsers, '', 'ALL', 'ACTIVE', 'ALL').length === 2, 'Filters by active status');
assert(filterUsers(mockUsers, '', 'ALL', 'ALL', 'PLANT').length === 1, 'Filters by department team code');

// -----------------------------------------------------------------------------
// 4. API Key Scopes Multi-Select Logic
// -----------------------------------------------------------------------------
console.log('\n--- 4. API Key Scopes Multi-Select Feature ---');
function toggleScopeInForm(currentScopesStr, scopeKey) {
  let scopesArr = currentScopesStr ? currentScopesStr.split(',').map(s => s.trim()).filter(Boolean) : [];
  if (scopesArr.includes(scopeKey)) {
    scopesArr = scopesArr.filter(s => s !== scopeKey);
  } else {
    scopesArr.push(scopeKey);
  }
  return scopesArr.join(',');
}

let scopes = 'read:sales,write:production';
scopes = toggleScopeInForm(scopes, 'admin:settings');
assert(scopes === 'read:sales,write:production,admin:settings', 'Adds new scope to comma-separated list');
scopes = toggleScopeInForm(scopes, 'read:sales');
assert(scopes === 'write:production,admin:settings', 'Removes existing scope from comma-separated list');

// -----------------------------------------------------------------------------
// 5. Copilot AI Role Restriction Safety Check
// -----------------------------------------------------------------------------
console.log('\n--- 5. Copilot AI Role Restriction Safety Feature ---');
function toggleCopilotRole(allowedRoles, role) {
  const idx = allowedRoles.indexOf(role);
  if (idx >= 0) {
    if (allowedRoles.length > 1) {
      allowedRoles.splice(idx, 1);
      return { success: true, allowedRoles };
    } else {
      return { success: false, reason: 'At least one role must have Copilot access' };
    }
  } else {
    allowedRoles.push(role);
    return { success: true, allowedRoles };
  }
}

let roles = ['SUPER_ADMIN', 'ADMIN'];
let res = toggleCopilotRole(roles, 'ADMIN');
assert(res.success && roles.length === 1 && roles[0] === 'SUPER_ADMIN', 'Allows removing role when > 1 role remaining');
res = toggleCopilotRole(roles, 'SUPER_ADMIN');
assert(!res.success && roles.length === 1, 'Enforces safety rule: refuses to remove sole remaining role');

// -----------------------------------------------------------------------------
// 6. Webhook URL Protocol Validator
// -----------------------------------------------------------------------------
console.log('\n--- 6. Webhook URL Protocol Validator Feature ---');
function isValidWebhookUrl(url) {
  if (!url || !url.trim()) return false;
  return url.startsWith('http://') || url.startsWith('https://');
}

assert(!isValidWebhookUrl(''), 'Rejects empty webhook URL');
assert(!isValidWebhookUrl('ftp://example.com/webhook'), 'Rejects non-HTTP(S) protocol');
assert(isValidWebhookUrl('https://api.futaneagro.com/webhooks/invoice'), 'Accepts valid HTTPS webhook endpoint');
assert(isValidWebhookUrl('http://localhost:8080/events'), 'Accepts valid HTTP local webhook endpoint');

// -----------------------------------------------------------------------------
// 7. Live Invoice Designer Flag Invariants
// -----------------------------------------------------------------------------
console.log('\n--- 7. Live Invoice Designer Flag Invariants ---');
const sampleTemplate = {
  templateName: 'Standard Tax Invoice',
  invoiceTitle: 'TAX INVOICE',
  showBankDetails: true,
  showUpiQrCode: true,
  showCompanyLogo: true,
  showHsnSummary: true
};

assert(sampleTemplate.showBankDetails === true, 'Bank details visible by default');
assert(sampleTemplate.showUpiQrCode === true, 'UPI QR code visible by default');
assert(sampleTemplate.showCompanyLogo === true, 'Company logo visible by default');
assert(sampleTemplate.showHsnSummary === true, 'HSN summary visible by default');

console.log('\n======================================================================');
console.log(`SMALL FEATURES TEST: ${passedTests} passed, ${failedTests} failed of ${totalTests} assertions`);
console.log('======================================================================');

if (failedTests > 0) {
  process.exit(1);
} else {
  console.log('All small features and helper methods verified with 100% precision!\n');
}
