const fs = require('fs');
let code = fs.readFileSync('frontend/src/app/components/features/dispatch/dispatch.component.ts', 'utf8');

const oldCode = `    forkJoin({
      sales: this.apiService.getSales(),
      dispatches: this.apiService.getDispatches()
    }).subscribe({
      next: ({ sales, dispatches }) => {
        this.sales = Array.isArray(sales) ? sales : (this.salesList || []);
        this.dispatches = Array.isArray(dispatches) ? dispatches : (this.dispatchesList || []);
        this.isLoading = false;
        this.selectedRowIds.clear();
      },`;

const newCode = `    this.apiService.getDispatches().subscribe({
      next: (dispatches) => {
        this.dispatches = Array.isArray(dispatches) ? dispatches : (this.dispatchesList || []);
        this.isLoading = false;
        this.selectedRowIds.clear();
      },`;

// Normalize CRLF to LF for matching
const normalizedCode = code.replace(/\r\n/g, '\n');
const normalizedOld = oldCode.replace(/\r\n/g, '\n');
const normalizedNew = newCode.replace(/\r\n/g, '\n');

if (normalizedCode.includes(normalizedOld)) {
  const replaced = normalizedCode.replace(normalizedOld, normalizedNew);
  // Write back with original CRLF
  fs.writeFileSync('frontend/src/app/components/features/dispatch/dispatch.component.ts', replaced.replace(/\n/g, '\r\n'), 'utf8');
  console.log('Successfully patched dispatch.component.ts!');
} else {
  console.log('Could not find oldCode in dispatch.component.ts');
}
