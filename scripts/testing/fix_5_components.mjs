import fs from 'fs';

const filesToFix = [
  'frontend/src/app/components/features/billing-hub/billing-hub.component.css',
  'frontend/src/app/components/features/machines/machines.component.css',
  'frontend/src/app/components/features/payments/payments.component.css',
  'frontend/src/app/components/features/sales/sales.component.css',
  'frontend/src/app/components/features/settings/settings.component.css'
];

filesToFix.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Replace the table header styling
  content = content.replace(
    /color:\s*#1e293b\s*!important;\s*background:\s*#f1f5f9\s*!important;\s*background-color:\s*#f1f5f9\s*!important;\s*border-top:\s*none\s*!important;\s*border-bottom:\s*2px\s+solid\s+#cbd5e1\s*!important;/g,
    `color: #064e3b !important;
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;`
  );

  content = content.replace(
    /background:\s*#f1f5f9\s*!important;\s*color:\s*#1e293b\s*!important;/g,
    `background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  color: #064e3b !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;`
  );

  content = content.replace(
    /color:\s*#1e293b\s*!important;\s*background:\s*#f1f5f9\s*!important;/g,
    `color: #064e3b !important;
  background: linear-gradient(180deg, #ecfdf5 0%, #e1f5eb 100%) !important;
  background-color: #ecfdf5 !important;
  border-top: 1px solid #ccebd7 !important;
  border-bottom: 2px solid #059669 !important;`
  );

  // Replace hover states as well
  content = content.replace(
    /thead\s+th:hover[^{]*\{[^}]*background:\s*#e2e8f0[^}]*\}/g,
    `thead th:hover { background: linear-gradient(180deg, #dcfce7 0%, #d1fae5 100%) !important; color: #022c22 !important; border-bottom: 2px solid #047857 !important; }`
  );

  fs.writeFileSync(file, content);
  console.log('Fixed file:', file);
});

