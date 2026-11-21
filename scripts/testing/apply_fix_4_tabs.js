const fs = require('fs');

// 1. Invoices
const invPath = 'frontend/src/app/components/features/invoices/invoices.component.css';
let invContent = fs.readFileSync(invPath, 'utf8');
const invTarget = `.enterprise-table th {
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
  font-weight: 700 !important;
  font-size: 11px !important;
  text-transform: uppercase !important;
  letter-spacing: 0.04em !important;
  padding: 9px 5px !important;
  border-bottom: 1px solid var(--border-color, #e2e8f0) !important;
  white-space: nowrap !important;
  vertical-align: middle !important;
  box-sizing: border-box !important;
}`;

const invReplacement = `.enterprise-table th {
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
  font-weight: 700 !important;
  font-size: 11.5px !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  padding: 0 8px !important;
  white-space: nowrap !important;
  vertical-align: middle !important;
  box-sizing: border-box !important;
}`;

if (invContent.replace(/\r\n/g, '\n').includes(invTarget.replace(/\r\n/g, '\n'))) {
  invContent = invContent.replace(/\r\n/g, '\n').replace(invTarget.replace(/\r\n/g, '\n'), invReplacement);
  fs.writeFileSync(invPath, invContent, 'utf8');
  console.log('Successfully updated invoices.component.css');
} else {
  console.log('Invoices target not matched');
}

// 2. Audit Logs
const auditPath = 'frontend/src/app/components/features/audit-logs/audit-logs.component.css';
let auditContent = fs.readFileSync(auditPath, 'utf8');
const auditTarget = `.enterprise-table thead th {
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.05em !important;
  padding: 10px 14px !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
  white-space: nowrap !important;
}`;

const auditReplacement = `.enterprise-table thead th {
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
  white-space: nowrap !important;
  box-sizing: border-box !important;
}`;

if (auditContent.replace(/\r\n/g, '\n').includes(auditTarget.replace(/\r\n/g, '\n'))) {
  auditContent = auditContent.replace(/\r\n/g, '\n').replace(auditTarget.replace(/\r\n/g, '\n'), auditReplacement);
  fs.writeFileSync(auditPath, auditContent, 'utf8');
  console.log('Successfully updated audit-logs.component.css');
} else {
  console.log('Audit logs target not matched');
}

// 3. Salaries
const salPath = 'frontend/src/app/components/features/salaries/salaries.component.css';
let salContent = fs.readFileSync(salPath, 'utf8');
const salTarget = `.modern-table thead th {
  background: var(--bg-hover, #f8fafc);
  color: var(--text-secondary, #475569);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-color, #e2e8f0);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}`;

const salReplacement = `.modern-table thead th {
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  box-sizing: border-box !important;
}`;

if (salContent.replace(/\r\n/g, '\n').includes(salTarget.replace(/\r\n/g, '\n'))) {
  salContent = salContent.replace(/\r\n/g, '\n').replace(salTarget.replace(/\r\n/g, '\n'), salReplacement);
  fs.writeFileSync(salPath, salContent, 'utf8');
  console.log('Successfully updated salaries.component.css');
} else {
  console.log('Salaries target not matched');
}
