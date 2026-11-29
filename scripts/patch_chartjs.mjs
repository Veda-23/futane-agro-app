import fs from 'fs';

// 1. Patch dashboard.component.ts
const dashFile = 'frontend/src/app/components/features/dashboard/dashboard.component.ts';
let dashCode = fs.readFileSync(dashFile, 'utf8');

dashCode = dashCode.replace(/import\s+\{\s*Chart,\s*registerables\s*\}\s+from\s+'chart\.js';\r?\n/, '');
dashCode = dashCode.replace(/Chart\.register\(\.\.\.registerables\);\r?\n/, '');

dashCode = dashCode.replace(
  /async\s+initOrUpdateCharts\(chartData:\s*any\)\s*\{/,
  `async initOrUpdateCharts(chartData: any) {\n    const { Chart, registerables } = await import('chart.js');\n    Chart.register(...registerables);`
);

dashCode = dashCode.replace(
  /drawSparkline\(canvas:\s*HTMLCanvasElement,\s*data:\s*number\[\]\)\s*\{/,
  `async drawSparkline(canvas: HTMLCanvasElement, data: number[]) {\n    const { Chart } = await import('chart.js');`
);

fs.writeFileSync(dashFile, dashCode, 'utf8');
console.log('Successfully patched Chart.js dynamic import in dashboard.component.ts');

// 2. Patch reports.component.ts
const repFile = 'frontend/src/app/components/features/reports/reports.component.ts';
let repCode = fs.readFileSync(repFile, 'utf8');

repCode = repCode.replace(/import\s+\{\s*Chart,\s*registerables\s*\}\s+from\s+'chart\.js';\r?\n/, '');
repCode = repCode.replace(/Chart\.register\(\.\.\.registerables\);\r?\n/, '');

repCode = repCode.replace(
  /renderChart\(\)\s*\{/,
  `async renderChart() {\n    const { Chart, registerables } = await import('chart.js');\n    Chart.register(...registerables);`
);

fs.writeFileSync(repFile, repCode, 'utf8');
console.log('Successfully patched Chart.js dynamic import in reports.component.ts');
