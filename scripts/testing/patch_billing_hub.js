const fs = require('fs');
const billPath = 'frontend/src/app/components/features/billing-hub/billing-hub.component.css';
let billContent = fs.readFileSync(billPath, 'utf8');

const billTarget = `.document-sheet .doc-table thead tr,
.document-sheet .doc-table th,
.doc-table th {
  background-color: var(--doc-theme) !important;
  background: var(--doc-theme) !important;
  color: #ffffff !important;
  font-weight: 800 !important;
  font-size: 10px !important;
  text-transform: uppercase !important;
  letter-spacing: 0.04em !important;
  padding: 4px 6px !important;
  border: 1px solid rgba(0, 0, 0, 0.25) !important;
  text-align: left !important;
  position: static !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  white-space: normal !important;
  box-sizing: border-box !important;
}`;

const billReplacement = `.document-sheet .doc-table thead tr,
.document-sheet .doc-table th,
.doc-table th {
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  font-weight: 700 !important;
  font-size: 11.5px !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  padding: 0 8px !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
  border-left: 1px solid #d1fae5 !important;
  border-right: 1px solid #d1fae5 !important;
  text-align: left !important;
  white-space: nowrap !important;
  box-sizing: border-box !important;
}`;

if (billContent.replace(/\r\n/g, '\n').includes(billTarget.replace(/\r\n/g, '\n'))) {
  billContent = billContent.replace(/\r\n/g, '\n').replace(billTarget.replace(/\r\n/g, '\n'), billReplacement);
  fs.writeFileSync(billPath, billContent, 'utf8');
  console.log('Successfully updated billing-hub.component.css');
} else {
  console.log('Billing hub target not matched');
}
