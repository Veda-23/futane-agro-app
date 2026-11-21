const fs = require('fs');
const path = require('path');

const EMERALD_GRADIENT = 'linear-gradient(135deg, #065F46 0%, #047857 100%)';
const EMERALD_HOVER = 'linear-gradient(135deg, #047857 0%, #064E3B 100%)';
const EMERALD_SHADOW_ICON = '0 4px 14px rgba(6, 95, 70, 0.28)';
const EMERALD_SHADOW_BTN = '0 4px 14px rgba(6, 95, 70, 0.32)';
const EMERALD_HOVER_SHADOW = '0 6px 18px rgba(6, 95, 70, 0.42)';

// 1. UPDATE transports.component.css
const transportsCssPath = path.resolve('frontend/src/app/components/features/transports/transports.component.css');
if (fs.existsSync(transportsCssPath)) {
  let css = fs.readFileSync(transportsCssPath, 'utf8');

  // Replace header-icon-box blue
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)\s*!important/g, `background: ${EMERALD_GRADIENT} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)/g, `background: ${EMERALD_GRADIENT}`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)\s*!important/g, `background: ${EMERALD_HOVER} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)/g, `background: ${EMERALD_HOVER}`);
  css = css.replace(/rgba\(11,\s*71,\s*212,\s*0\.28\)/g, 'rgba(6, 95, 70, 0.28)');
  css = css.replace(/rgba\(11,\s*71,\s*212,\s*0\.32\)/g, 'rgba(6, 95, 70, 0.32)');
  css = css.replace(/rgba\(11,\s*71,\s*212,\s*0\.38\)/g, 'rgba(6, 95, 70, 0.42)');
  css = css.replace(/rgba\(11,\s*71,\s*212,\s*0\.42\)/g, 'rgba(6, 95, 70, 0.42)');

  // Fix table thead background & table layout
  css = css.replace(/\.enterprise-transports-table\s*thead\s*\{[^}]*\}/g, `.enterprise-transports-table thead {
  background: linear-gradient(180deg, #064E3B 0%, #047857 100%) !important;
  background-color: #064E3B !important;
  border-bottom: 2px solid #022c22 !important;
}`);

  css = css.replace(/table-layout:\s*fixed\s*!important;/, 'table-layout: auto !important; min-width: 1350px !important;');
  css = css.replace(/min-width:\s*100%\s*!important;\s*max-width:\s*100%\s*!important;/, 'min-width: 1350px !important;');

  // Ensure ALL headers in enterprise-transports-table have emerald background and white text
  if (!css.includes('.enterprise-transports-table th.col-status')) {
    css += `
/* Unified Emerald Table Headers for Transports */
.enterprise-transports-table th,
.enterprise-transports-table thead th,
.enterprise-transports-table th.col-status,
.enterprise-transports-table th.col-actions,
.enterprise-transports-table th.sortable-th {
  background: linear-gradient(180deg, #064E3B 0%, #047857 100%) !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  border-top: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-bottom: 2px solid #022c22 !important;
  border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
  vertical-align: middle !important;
}

.enterprise-transports-table th.col-date { min-width: 125px !important; }
.enterprise-transports-table th.col-truck { min-width: 155px !important; }
.enterprise-transports-table th.col-driver { min-width: 210px !important; }
.enterprise-transports-table th.col-rent { min-width: 130px !important; text-align: center !important; }
.enterprise-transports-table th.col-advance { min-width: 130px !important; text-align: center !important; }
.enterprise-transports-table th.col-balance { min-width: 130px !important; text-align: center !important; }
.enterprise-transports-table th.col-status { min-width: 130px !important; text-align: center !important; }
.enterprise-transports-table th.col-actions { min-width: 135px !important; text-align: center !important; }
`;
  }

  fs.writeFileSync(transportsCssPath, css, 'utf8');
  console.log('Successfully updated transports.component.css');
}

// 2. UPDATE drivers.component.css
const driversCssPath = path.resolve('frontend/src/app/components/features/drivers/drivers.component.css');
if (fs.existsSync(driversCssPath)) {
  let css = fs.readFileSync(driversCssPath, 'utf8');
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)\s*!important/g, `background: ${EMERALD_GRADIENT} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)/g, `background: ${EMERALD_GRADIENT}`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)\s*!important/g, `background: ${EMERALD_HOVER} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)/g, `background: ${EMERALD_HOVER}`);
  css = css.replace(/\.enterprise-drivers-table\s*thead\s*\{[^}]*\}/g, `.enterprise-drivers-table thead {
  background: linear-gradient(180deg, #064E3B 0%, #047857 100%) !important;
  background-color: #064E3B !important;
  border-bottom: 2px solid #022c22 !important;
}`);

  if (!css.includes('.enterprise-drivers-table th.col-status')) {
    css += `
/* Unified Emerald Table Headers for Drivers */
.enterprise-drivers-table th,
.enterprise-drivers-table thead th,
.enterprise-drivers-table th.col-status,
.enterprise-drivers-table th.col-actions,
.enterprise-drivers-table th.sortable-th {
  background: linear-gradient(180deg, #064E3B 0%, #047857 100%) !important;
  background-color: #064E3B !important;
  color: #ffffff !important;
  border-top: 1px solid rgba(255, 255, 255, 0.15) !important;
  border-bottom: 2px solid #022c22 !important;
  border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
}
`;
  }
  fs.writeFileSync(driversCssPath, css, 'utf8');
  console.log('Successfully updated drivers.component.css');
}

// 3. UPDATE dispatch.component.css
const dispatchCssPath = path.resolve('frontend/src/app/components/features/dispatch/dispatch.component.css');
if (fs.existsSync(dispatchCssPath)) {
  let css = fs.readFileSync(dispatchCssPath, 'utf8');
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)\s*!important/g, `background: ${EMERALD_GRADIENT} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)/g, `background: ${EMERALD_GRADIENT}`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)\s*!important/g, `background: ${EMERALD_HOVER} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)/g, `background: ${EMERALD_HOVER}`);
  fs.writeFileSync(dispatchCssPath, css, 'utf8');
  console.log('Successfully updated dispatch.component.css');
}

// 4. UPDATE bank.component.css
const bankCssPath = path.resolve('frontend/src/app/components/features/bank/bank.component.css');
if (fs.existsSync(bankCssPath)) {
  let css = fs.readFileSync(bankCssPath, 'utf8');
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)\s*!important/g, `background: ${EMERALD_GRADIENT} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)/g, `background: ${EMERALD_GRADIENT}`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)\s*!important/g, `background: ${EMERALD_HOVER} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)/g, `background: ${EMERALD_HOVER}`);
  fs.writeFileSync(bankCssPath, css, 'utf8');
  console.log('Successfully updated bank.component.css');
}

// 5. UPDATE payments.component.css
const paymentsCssPath = path.resolve('frontend/src/app/components/features/payments/payments.component.css');
if (fs.existsSync(paymentsCssPath)) {
  let css = fs.readFileSync(paymentsCssPath, 'utf8');
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)\s*!important/g, `background: ${EMERALD_GRADIENT} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)/g, `background: ${EMERALD_GRADIENT}`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)\s*!important/g, `background: ${EMERALD_HOVER} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)/g, `background: ${EMERALD_HOVER}`);
  fs.writeFileSync(paymentsCssPath, css, 'utf8');
  console.log('Successfully updated payments.component.css');
}

// 6. UPDATE production.component.css
const productionCssPath = path.resolve('frontend/src/app/components/features/production/production.component.css');
if (fs.existsSync(productionCssPath)) {
  let css = fs.readFileSync(productionCssPath, 'utf8');
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)\s*!important/g, `background: ${EMERALD_GRADIENT} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0B47D4\s*0%,\s*#0066FF\s*100%\)/g, `background: ${EMERALD_GRADIENT}`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)\s*!important/g, `background: ${EMERALD_HOVER} !important`);
  css = css.replace(/background:\s*linear-gradient\(135deg,\s*#0050D8\s*0%,\s*#0055E6\s*100%\)/g, `background: ${EMERALD_HOVER}`);
  fs.writeFileSync(productionCssPath, css, 'utf8');
  console.log('Successfully updated production.component.css');
}
