const fs = require('fs');

const targets = [
  {
    path: 'frontend/src/app/components/features/transports/transports.component.html',
    find: '<div class="table-container table-responsive">',
    replace: '<div class="table-container table-responsive" [class.print-hidden-on-modal]="isViewModalOpen">'
  },
  {
    path: 'frontend/src/app/components/features/payments/payments.component.html',
    find: '<div class="table-responsive-viewport"',
    replace: '<div class="table-responsive-viewport table-container" [class.print-hidden-on-modal]="selectedPaymentForVoucher"'
  },
  {
    path: 'frontend/src/app/components/features/expenses/expenses.component.html',
    find: '<div class="table-container"',
    replace: '<div class="table-container" [class.print-hidden-on-modal]="showVoucherModal"'
  },
  {
    path: 'frontend/src/app/components/features/salaries/salaries.component.html',
    find: '<div class="table-container table-responsive">',
    replace: '<div class="table-container table-responsive" [class.print-hidden-on-modal]="isViewModalOpen">'
  },
  {
    path: 'frontend/src/app/components/features/bank/bank.component.html',
    find: '<div class="table-container"',
    replace: '<div class="table-container" [class.print-hidden-on-modal]="showViewModal"'
  },
  {
    path: 'frontend/src/app/components/features/dispatch/dispatch.component.html',
    find: '<div class="erp-table-responsive"',
    replace: '<div class="erp-table-responsive table-container" [class.print-hidden-on-modal]="showDispatchDossierModal"'
  },
  {
    path: 'frontend/src/app/components/features/production/production.component.html',
    find: '<div class="table-responsive table-wrapper-custom"',
    replace: '<div class="table-responsive table-wrapper-custom table-container" [class.print-hidden-on-modal]="showPpdDossierModal"'
  }
];

let count = 0;
for (const t of targets) {
  let content = fs.readFileSync(t.path, 'utf8');
  if (content.includes(t.find)) {
    content = content.replace(t.find, t.replace);
    fs.writeFileSync(t.path, content, 'utf8');
    console.log('Successfully updated:', t.path);
    count++;
  } else {
    console.log('Not found in:', t.path);
  }
}
console.log('Total updated in this pass:', count);
