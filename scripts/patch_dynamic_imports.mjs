import fs from 'fs';

const file = 'frontend/src/app/components/features/reports/reports.component.ts';
let code = fs.readFileSync(file, 'utf8');

// Remove static imports of jsPDF and html2canvas
code = code.replace(/import\s+\{\s*jsPDF\s*\}\s+from\s+'jspdf';\r?\n/, '');
code = code.replace(/import\s+html2canvas\s+from\s+'html2canvas';\r?\n/, '');

// Replace exportReportToPdf() body with dynamic imports
code = code.replace(
  /this\.notificationService\.info\('Generating PDF', 'Please wait\.\.\.'\);\r?\n\s*try\s*\{\r?\n\s*const canvas = await html2canvas/,
  `this.notificationService.info('Generating PDF', 'Please wait...');\n    try {\n      const [{ jsPDF }, html2canvas] = await Promise.all([\n        import('jspdf'),\n        import('html2canvas').then(m => m.default)\n      ]);\n      const canvas = await html2canvas`
);

fs.writeFileSync(file, code, 'utf8');
console.log('Successfully patched dynamic imports in reports.component.ts');
