import fs from 'fs';

const p = 'frontend/src/app/components/features/settings/settings.component.css';
let c = fs.readFileSync(p, 'utf8');

const masterTh = `height: 42px !important;
  min-height: 42px !important;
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
  vertical-align: middle !important;
  white-space: nowrap !important;`;

// 1. .enterprise-table thead th
c = c.replace(
  /\.enterprise-table thead th\s*\{[^}]+\}/,
  `.enterprise-table thead th {\n  ${masterTh}\n}`
);

// 2. .rbac-matrix-table thead th
c = c.replace(
  /\.rbac-matrix-table thead th\s*\{[^}]+\}/,
  `.rbac-matrix-table thead th {\n  position: sticky;\n  top: 0;\n  z-index: 10;\n  ${masterTh}\n}`
);

// 3. .dept-table thead th
c = c.replace(
  /\.dept-table thead th\s*\{[^}]+\}/,
  `.dept-table thead th {\n  ${masterTh}\n}`
);

// 4. .infra-table thead th
c = c.replace(
  /\.infra-table thead th\s*\{[^}]+\}/,
  `.infra-table thead th {\n  ${masterTh}\n}`
);

fs.writeFileSync(p, c);
console.log('Successfully updated settings.component.css table headers!');

