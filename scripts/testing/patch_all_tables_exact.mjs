import fs from 'fs';
import path from 'path';

const masterRules = `  height: 42px !important;
  min-height: 42px !important;
  max-height: 42px !important;
  line-height: 40px !important;
  padding: 0 12px !important;
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.055em !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
  white-space: nowrap !important;`;

const componentTargets = [
  'frontend/src/app/components/features/transports/transports.component.css',
  'frontend/src/app/components/features/drivers/drivers.component.css',
  'frontend/src/app/components/features/payments/payments.component.css',
  'frontend/src/app/components/features/sales/sales.component.css',
  'frontend/src/app/components/features/analytics/analytics.component.css',
  'frontend/src/app/components/features/vendors/vendors.component.css',
  'frontend/src/app/components/features/invoices/invoices.component.css'
];

componentTargets.forEach(filePath => {
  let css = fs.readFileSync(filePath, 'utf8');

  // Fix transports
  if (filePath.includes('transports')) {
    css = css.replace(
      /\.enterprise-transports-table\s+th\s*\{[^}]+\}/,
      `.enterprise-transports-table th {\n${masterRules}\n}`
    );
    css = css.replace(
      /\.enterprise-transports-table\s+thead\s*\{[^}]+\}/,
      `.enterprise-transports-table thead {\n  background: #ecfdf5 !important;\n  border-bottom: 2px solid #059669 !important;\n}`
    );
  }

  // Fix drivers
  if (filePath.includes('drivers')) {
    css = css.replace(
      /\.enterprise-drivers-table\s+th\s*\{[^}]+\}/,
      `.enterprise-drivers-table th {\n${masterRules}\n}`
    );
    css = css.replace(
      /\.enterprise-drivers-table\s+thead\s*\{[^}]+\}/,
      `.enterprise-drivers-table thead {\n  background: #ecfdf5 !important;\n  border-bottom: 2px solid #059669 !important;\n}`
    );
  }

  // Fix payments
  if (filePath.includes('payments')) {
    css = css.replace(
      /\.enterprise-payments-table\s+thead\s+th\s*\{[^}]+\}/,
      `.enterprise-payments-table thead th {\n${masterRules}\n}`
    );
  }

  // Fix sales
  if (filePath.includes('sales')) {
    css = css.replace(
      /\.enterprise-sales-table\s+th\s*\{[^}]+\}/g,
      `.enterprise-sales-table th {\n${masterRules}\n}`
    );
  }

  // Fix vendors
  if (filePath.includes('vendors')) {
    css = css.replace(
      /\.enterprise-vendors-table\s+th\s*\{[^}]+\}/g,
      `.enterprise-vendors-table th {\n${masterRules}\n}`
    );
  }

  // Fix analytics
  if (filePath.includes('analytics')) {
    css = css.replace(
      /\.enterprise-data-table\s+th\s*\{[^}]+\}/g,
      `.enterprise-data-table th {\n${masterRules}\n}`
    );
  }

  fs.writeFileSync(filePath, css);
  console.log('Patched file:', filePath);
});

