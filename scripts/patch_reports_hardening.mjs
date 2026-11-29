import fs from 'fs';

// Patch reports.component.ts
let repTs = fs.readFileSync('frontend/src/app/components/features/reports/reports.component.ts', 'utf8');

const docComment = `  /**
   * ARCHITECTURE INVARIANT: Reporting Totals & Visualizations
   * All reportTotals and Chart.js datasets are strictly computed over 100% of filteredReportData
   * for the selected date range. Table rendering uses client-side paginatedReportData
   * (default 25 records/page) to prevent DOM bloat on large datasets without sacrificing complete reporting accuracy.
   */
  get paginatedReportData(): any[] {
    return this.pagedReportData;
  }

  get pagedReportData(): any[] {`;

repTs = repTs.replace('  get pagedReportData(): any[] {', docComment);
fs.writeFileSync('frontend/src/app/components/features/reports/reports.component.ts', repTs);
console.log('Updated reports.component.ts');

// Patch reports.component.html
let repHtml = fs.readFileSync('frontend/src/app/components/features/reports/reports.component.html', 'utf8');
repHtml = repHtml.replace(
    '<tr *ngFor="let ex of filteredReportData; trackBy: trackById">',
    '<tr *ngFor="let ex of paginatedReportData; trackBy: trackById">'
);
fs.writeFileSync('frontend/src/app/components/features/reports/reports.component.html', repHtml);
console.log('Updated reports.component.html');
