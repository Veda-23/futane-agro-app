const fs = require('fs');
const path = require('path');

// 1. Update production.component.ts
const tsPath = path.resolve('frontend/src/app/components/features/production/production.component.ts');
let tsContent = fs.readFileSync(tsPath, 'utf8');

const targetMethod = `  savePpd() {
    const editId = (this.ppdForm as any).id;`;

const newMethod = `  isSubmittingPpd: boolean = false;
  savePpd() {
    if (this.isSubmittingPpd) return;
    this.isSubmittingPpd = true;
    const editId = (this.ppdForm as any).id;`;

tsContent = tsContent.replace(targetMethod, newMethod);

// Add reset in next and error
tsContent = tsContent.replace(
  "this.loadData();\n          this.notificationService.success('Updated'",
  "this.isSubmittingPpd = false;\n          this.loadData();\n          this.notificationService.success('Updated'"
);
tsContent = tsContent.replace(
  "error: (err) => this.notificationService.error('Error', err.error?.message || err.message)",
  "error: (err) => { this.isSubmittingPpd = false; this.notificationService.error('Error', err.error?.message || err.message); }"
);
tsContent = tsContent.replace(
  "if (newItem) this.ppdList.unshift(newItem);\n          this.loadData();",
  "this.isSubmittingPpd = false;\n          if (newItem) this.ppdList.unshift(newItem);\n          this.loadData();"
);

fs.writeFileSync(tsPath, tsContent, 'utf8');

// 2. Update production.component.html
const htmlPath = path.resolve('frontend/src/app/components/features/production/production.component.html');
let htmlContent = fs.readFileSync(htmlPath, 'utf8');

htmlContent = htmlContent.replace(
  '<button type="submit" class="btn btn-primary btn-save-entry">',
  '<button type="submit" class="btn btn-primary btn-save-entry" [disabled]="isSubmittingPpd">'
);

fs.writeFileSync(htmlPath, htmlContent, 'utf8');
console.log('Successfully added double-submit guard to Production entry!');
