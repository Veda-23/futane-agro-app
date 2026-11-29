import fs from 'fs';

const htmlFile = 'frontend/src/app/components/features/reports/reports.component.html';
let html = fs.readFileSync(htmlFile, 'utf8');

// Replace *ngFor="let row of filteredReportData with paginatedReportData
html = html.replace(/\*ngFor="let row of filteredReportData/g, '*ngFor="let row of paginatedReportData');
html = html.replace(/\*ngFor="let s of filteredReportData/g, '*ngFor="let s of paginatedReportData');
html = html.replace(/\*ngFor="let item of filteredReportData/g, '*ngFor="let item of paginatedReportData');
html = html.replace(/\*ngFor="let sal of filteredReportData/g, '*ngFor="let sal of paginatedReportData');
html = html.replace(/\*ngFor="let t of filteredReportData/g, '*ngFor="let t of paginatedReportData');
html = html.replace(/\*ngFor="let e of filteredReportData/g, '*ngFor="let e of paginatedReportData');

fs.writeFileSync(htmlFile, html, 'utf8');
console.log('Successfully switched reports table to paginatedReportData');
