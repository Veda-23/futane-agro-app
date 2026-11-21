import fs from 'fs';

console.log('=== Replicating Reference Toolbar & Table Header Style Across All Tabs ===');

// 1. UPDATE styles.scss
const stylesPath = 'frontend/src/styles.scss';
let styles = fs.readFileSync(stylesPath, 'utf8');

// Append or update the Reference UI Consistency Block
const refMarker = '/* ── 4. REFERENCE UI EXACT REPLICATION (GREEN ICONS, DENSITY & HEADERS) ── */';
const refBlock = `${refMarker}
/* Green Icons Matching Reference Image (Raw Materials Gold Standard) */
.search-icon,
.inv-search-icon,
.toolbar-search-box i.bi-search,
.search-input-box i.bi-search,
.toolbar-search-wrapper i.bi-search,
.search-wrapper i.bi-search,
.erp-search-box i.bi-search {
  color: #059669 !important;
  font-size: 13.5px !important;
}

.filter-trigger-btn i.bi-funnel,
.btn-filter i.bi-funnel,
.filter-popover-wrapper button i.bi-funnel,
button.filter-trigger-btn i,
.filter-trigger-btn i {
  color: #059669 !important;
  font-size: 13.5px !important;
}

.columns-dropdown-wrap i.bi-layout-three-columns,
.col-manager-dropdown-wrapper i.bi-layout-three-columns,
.btn-cols i.bi-layout-three-columns,
button.btn-toolbar-compact i.bi-layout-three-columns,
.toolbar-right-controls i.bi-layout-three-columns,
.toolbar-right-cluster i.bi-layout-three-columns,
.erp-control-right i.bi-layout-three-columns,
button i.bi-layout-three-columns,
button i.bi-columns-gap {
  color: #059669 !important;
  font-size: 13.5px !important;
}

/* Density Toggle Group: Exact Match to Reference Image */
.density-group,
.density-btn-group,
.erp-control-right .density-group {
  display: inline-flex !important;
  align-items: center !important;
  border: 1px solid #cbd5e1 !important;
  border-radius: 8px !important;
  overflow: hidden !important;
  background: #ffffff !important;
  height: 38px !important;
  box-sizing: border-box !important;
}

.density-btn,
.btn-density {
  height: 36px !important;
  width: 36px !important;
  min-width: 36px !important;
  max-width: 36px !important;
  padding: 0 !important;
  border: none !important;
  background: transparent !important;
  color: #64748b !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  font-size: 14px !important;
  transition: all 0.15s ease !important;
}

.density-btn:hover,
.btn-density:hover {
  background: #f1f5f9 !important;
  color: #0f172a !important;
}

.density-btn.active,
.btn-density.active {
  background: #065F46 !important;
  color: #ffffff !important;
  font-weight: 700 !important;
  border-color: #065F46 !important;
}

.density-btn.active i,
.density-btn.active .bi,
.btn-density.active i,
.btn-density.active .bi {
  color: #ffffff !important;
}

/* Columns Manager Button: Exact Match to Reference Image */
.columns-dropdown-wrap > button,
.col-manager-dropdown-wrapper > button,
.btn-cols,
.erp-dropdown > button,
.btn-toolbar-tool,
.btn-toolbar-compact {
  height: 38px !important;
  border: 1px solid #cbd5e1 !important;
  border-radius: 8px !important;
  padding: 0 14px !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  background: #ffffff !important;
  color: #334155 !important;
  cursor: pointer !important;
  transition: all 0.15s ease !important;
  box-sizing: border-box !important;
}

.columns-dropdown-wrap > button:hover,
.col-manager-dropdown-wrapper > button:hover,
.btn-cols:hover,
.erp-dropdown > button:hover,
.btn-toolbar-tool:hover {
  background: #f8fafc !important;
  border-color: #94a3b8 !important;
  color: #0f172a !important;
}

/* Checkbox Column Header & Cells */
th.col-checkbox,
th.th-checkbox,
td.col-checkbox,
td.td-checkbox,
.col-th-checkbox {
  width: 44px !important;
  min-width: 44px !important;
  max-width: 44px !important;
  text-align: center !important;
  padding: 0 8px !important;
  vertical-align: middle !important;
}

th.col-checkbox input[type="checkbox"],
th.th-checkbox input[type="checkbox"],
td.col-checkbox input[type="checkbox"],
td.td-checkbox input[type="checkbox"] {
  width: 16px !important;
  height: 16px !important;
  border-radius: 4px !important;
  border: 1.5px solid #94a3b8 !important;
  cursor: pointer !important;
  accent-color: #059669 !important;
  margin: 0 !important;
  vertical-align: middle !important;
}

/* Clean 42px Header Height with Subtle Border Bottom */
table thead th,
.table thead th,
.enterprise-table thead th,
.modern-table thead th,
.inv-table thead th,
.vendor-data-table thead th,
.enterprise-data-table thead th,
.erp-table thead th {
  height: 42px !important;
  min-height: 42px !important;
  background: #f8fafc !important;
  color: #475569 !important;
  font-size: 11px !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.03em !important;
  border-bottom: 2px solid #e2e8f0 !important;
  border-top: none !important;
  border-left: none !important;
  border-right: none !important;
  padding: 0 12px !important;
  vertical-align: middle !important;
  white-space: nowrap !important;
  overflow: visible !important;
  text-overflow: clip !important;
}
`;

if (styles.includes(refMarker)) {
  const parts = styles.split(refMarker);
  styles = parts[0] + refBlock;
} else {
  styles += '\n' + refBlock;
}
fs.writeFileSync(stylesPath, styles, 'utf8');
console.log('✓ Updated frontend/src/styles.scss');

// 2. UPDATE bank.component.html & bank.component.ts
const bankHtmlPath = 'frontend/src/app/components/features/bank/bank.component.html';
let bankHtml = fs.readFileSync(bankHtmlPath, 'utf8');

// Replace Cols with Columns (N)
bankHtml = bankHtml.replace(/<span>Cols<\/span>/g, `<span>Columns ({{ visibleColumnCount }})</span>`);

// Add checkbox column to bank table header if missing
if (!bankHtml.includes('th-checkbox') && !bankHtml.includes('col-checkbox')) {
  bankHtml = bankHtml.replace(
    /<thead>\s*<tr>/,
    `<thead>
          <tr>
            <th class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
              <input type="checkbox" class="form-check-input" [checked]="isAllSelected()" (change)="toggleSelectAll($event)" aria-label="Select all transactions">
            </th>`
  );
  bankHtml = bankHtml.replace(
    /<tr \*ngFor="let bt of paginatedList; trackBy: trackById"[^>]*>/,
    `$&
            <td class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
              <input type="checkbox" class="form-check-input" [checked]="selectedRows.has(bt.id)" (change)="toggleRowSelection(bt.id)" aria-label="Select transaction">
            </td>`
  );
}
fs.writeFileSync(bankHtmlPath, bankHtml, 'utf8');
console.log('✓ Updated frontend/src/app/components/features/bank/bank.component.html');

const bankTsPath = 'frontend/src/app/components/features/bank/bank.component.ts';
let bankTs = fs.readFileSync(bankTsPath, 'utf8');
if (!bankTs.includes('selectedRows: Set<string>')) {
  const helperCode = `
  selectedRows: Set<string> = new Set<string>();

  get visibleColumnCount(): number {
    return this.defaultCols.filter(col => this.isColumnVisible('bank', col)).length;
  }

  isAllSelected(): boolean {
    if (!this.paginatedList || this.paginatedList.length === 0) return false;
    return this.paginatedList.every(bt => this.selectedRows.has(bt.id));
  }

  toggleSelectAll(event: any): void {
    if (event.target.checked) {
      this.paginatedList.forEach(bt => this.selectedRows.add(bt.id));
    } else {
      this.selectedRows.clear();
    }
  }

  toggleRowSelection(id: string): void {
    if (this.selectedRows.has(id)) {
      this.selectedRows.delete(id);
    } else {
      this.selectedRows.add(id);
    }
  }
`;
  bankTs = bankTs.replace(/export class BankComponent[^{]*{/, `$&${helperCode}`);
  fs.writeFileSync(bankTsPath, bankTs, 'utf8');
  console.log('✓ Updated frontend/src/app/components/features/bank/bank.component.ts');
}

// 3. UPDATE expenses.component.html & expenses.component.ts
const expHtmlPath = 'frontend/src/app/components/features/expenses/expenses.component.html';
let expHtml = fs.readFileSync(expHtmlPath, 'utf8');
expHtml = expHtml.replace(/<span>Cols<\/span>/g, `<span>Columns ({{ visibleColumnCount }})</span>`);

if (!expHtml.includes('th-checkbox') && !expHtml.includes('col-checkbox')) {
  expHtml = expHtml.replace(
    /<thead>\s*<tr>/,
    `<thead>
          <tr>
            <th class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
              <input type="checkbox" class="form-check-input" [checked]="isAllSelected()" (change)="toggleSelectAll($event)" aria-label="Select all expenses">
            </th>`
  );
  expHtml = expHtml.replace(
    /<tr \*ngFor="let e of paginatedList; trackBy: trackById"[^>]*>/,
    `$&
            <td class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
              <input type="checkbox" class="form-check-input" [checked]="selectedRows.has(e.id)" (change)="toggleRowSelection(e.id)" aria-label="Select expense">
            </td>`
  );
}
fs.writeFileSync(expHtmlPath, expHtml, 'utf8');
console.log('✓ Updated frontend/src/app/components/features/expenses/expenses.component.html');

const expTsPath = 'frontend/src/app/components/features/expenses/expenses.component.ts';
let expTs = fs.readFileSync(expTsPath, 'utf8');
if (!expTs.includes('selectedRows: Set<string>')) {
  const helperCode = `
  selectedRows: Set<string> = new Set<string>();

  get visibleColumnCount(): number {
    return this.defaultCols.filter(col => this.isColumnVisible('expenses', col)).length;
  }

  isAllSelected(): boolean {
    if (!this.paginatedList || this.paginatedList.length === 0) return false;
    return this.paginatedList.every(e => this.selectedRows.has(e.id));
  }

  toggleSelectAll(event: any): void {
    if (event.target.checked) {
      this.paginatedList.forEach(e => this.selectedRows.add(e.id));
    } else {
      this.selectedRows.clear();
    }
  }

  toggleRowSelection(id: string): void {
    if (this.selectedRows.has(id)) {
      this.selectedRows.delete(id);
    } else {
      this.selectedRows.add(id);
    }
  }
`;
  expTs = expTs.replace(/export class ExpensesComponent[^{]*{/, `$&${helperCode}`);
  fs.writeFileSync(expTsPath, expTs, 'utf8');
  console.log('✓ Updated frontend/src/app/components/features/expenses/expenses.component.ts');
}

// 4. UPDATE inventory.component.html & inventory.component.ts
const invHtmlPath = 'frontend/src/app/components/features/inventory/inventory.component.html';
let invHtml = fs.readFileSync(invHtmlPath, 'utf8');

if (!invHtml.includes('th class="col-checkbox"')) {
  invHtml = invHtml.replace(
    /<table class="inv-table"[^>]*>\s*<thead>\s*<tr>/,
    `$&
            <th class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
              <input type="checkbox" class="form-check-input" [checked]="isAllSelected()" (change)="toggleSelectAll($event)" aria-label="Select all inventory items">
            </th>`
  );
  invHtml = invHtml.replace(
    /<tr \*ngFor="let inv of paginatedList; trackBy: trackById"[^>]*>/,
    `$&
            <td class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
              <input type="checkbox" class="form-check-input" [checked]="selectedRows.has(inv.id ?? inv.inventoryId)" (change)="toggleRowSelection(inv.id ?? inv.inventoryId)" aria-label="Select item">
            </td>`
  );
}
fs.writeFileSync(invHtmlPath, invHtml, 'utf8');
console.log('✓ Updated frontend/src/app/components/features/inventory/inventory.component.html');

const invTsPath = 'frontend/src/app/components/features/inventory/inventory.component.ts';
let invTs = fs.readFileSync(invTsPath, 'utf8');
if (!invTs.includes('selectedRows: Set<string>')) {
  const helperCode = `
  selectedRows: Set<string> = new Set<string>();

  isAllSelected(): boolean {
    if (!this.paginatedList || this.paginatedList.length === 0) return false;
    return this.paginatedList.every(i => this.selectedRows.has(i.id ?? i.inventoryId));
  }

  toggleSelectAll(event: any): void {
    if (event.target.checked) {
      this.paginatedList.forEach(i => this.selectedRows.add(i.id ?? i.inventoryId));
    } else {
      this.selectedRows.clear();
    }
  }

  toggleRowSelection(id: string): void {
    if (this.selectedRows.has(id)) {
      this.selectedRows.delete(id);
    } else {
      this.selectedRows.add(id);
    }
  }
`;
  invTs = invTs.replace(/export class InventoryComponent[^{]*{/, `$&${helperCode}`);
  fs.writeFileSync(invTsPath, invTs, 'utf8');
  console.log('✓ Updated frontend/src/app/components/features/inventory/inventory.component.ts');
}

// 5. UPDATE employees.component.html & employees.component.ts
const empHtmlPath = 'frontend/src/app/components/features/employees/employees.component.html';
let empHtml = fs.readFileSync(empHtmlPath, 'utf8');

if (!empHtml.includes('th class="col-checkbox"')) {
  empHtml = empHtml.replace(
    /<table class="table modern-table"[^>]*>\s*<thead>\s*<tr>/,
    `$&
            <th class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
              <input type="checkbox" class="form-check-input" [checked]="isAllSelected()" (change)="toggleSelectAll($event)" aria-label="Select all staff">
            </th>`
  );
  empHtml = empHtml.replace(
    /<tr \*ngFor="let emp of getProcessedList\(filteredEmployees, 'employees'\); trackBy: trackById"[^>]*>/,
    `$&
            <td class="col-checkbox" style="width: 44px; min-width: 44px; text-align: center;">
              <input type="checkbox" class="form-check-input" [checked]="selectedRows.has(emp.id)" (change)="toggleRowSelection(emp.id)" aria-label="Select staff member">
            </td>`
  );
}
fs.writeFileSync(empHtmlPath, empHtml, 'utf8');
console.log('✓ Updated frontend/src/app/components/features/employees/employees.component.html');

const empTsPath = 'frontend/src/app/components/features/employees/employees.component.ts';
let empTs = fs.readFileSync(empTsPath, 'utf8');
if (!empTs.includes('selectedRows: Set<string>')) {
  const helperCode = `
  selectedRows: Set<string> = new Set<string>();

  isAllSelected(): boolean {
    const list = this.getProcessedList(this.filteredEmployees, 'employees');
    if (!list || list.length === 0) return false;
    return list.every(e => this.selectedRows.has(e.id));
  }

  toggleSelectAll(event: any): void {
    const list = this.getProcessedList(this.filteredEmployees, 'employees');
    if (event.target.checked) {
      list.forEach(e => this.selectedRows.add(e.id));
    } else {
      this.selectedRows.clear();
    }
  }

  toggleRowSelection(id: string): void {
    if (this.selectedRows.has(id)) {
      this.selectedRows.delete(id);
    } else {
      this.selectedRows.add(id);
    }
  }
`;
  empTs = empTs.replace(/export class EmployeesComponent[^{]*{/, `$&${helperCode}`);
  fs.writeFileSync(empTsPath, empTs, 'utf8');
  console.log('✓ Updated frontend/src/app/components/features/employees/employees.component.ts');
}

// 6. UPDATE dispatch.component.html & dispatch.component.ts
const dspHtmlPath = 'frontend/src/app/components/features/dispatch/dispatch.component.html';
let dspHtml = fs.readFileSync(dspHtmlPath, 'utf8');

// Add Filters button in dispatch toolbar if missing
if (!dspHtml.includes('filter-trigger-btn') && !dspHtml.includes('Filters')) {
  const filterBtn = `
      <!-- Filters Button -->
      <div class="filter-popover-wrapper" (click)="$event.stopPropagation()">
        <button type="button" class="btn btn-secondary filter-trigger-btn" (click)="statusFilter = statusFilter === 'ALL' ? 'delivered' : 'ALL'; currentPage = 1" title="Toggle quick status filter">
          <i class="bi bi-funnel me-1"></i>
          <span>Filters</span>
          <span class="filter-badge" *ngIf="statusFilter !== 'ALL'">1</span>
        </button>
      </div>`;
  dspHtml = dspHtml.replace(/<\/div>\s*<\/div>\s*<div class="erp-control-right">/, `</div>${filterBtn}\n    </div>\n    <div class="erp-control-right">`);
}

// Update Columns button label
dspHtml = dspHtml.replace(/<i class="bi bi-layout-three-columns me-1"><\/i>\s*Columns/g, `<i class="bi bi-layout-three-columns me-1"></i><span>Columns ({{ visibleColumnsCount }})</span>`);
fs.writeFileSync(dspHtmlPath, dspHtml, 'utf8');
console.log('✓ Updated frontend/src/app/components/features/dispatch/dispatch.component.html');

const dspTsPath = 'frontend/src/app/components/features/dispatch/dispatch.component.ts';
let dspTs = fs.readFileSync(dspTsPath, 'utf8');
if (!dspTs.includes('get visibleColumnsCount(): number')) {
  const helperCode = `
  get visibleColumnsCount(): number {
    return this.defaultCols.filter(col => this.isColumnVisible(col)).length;
  }
`;
  dspTs = dspTs.replace(/export class DispatchComponent[^{]*{/, `$&${helperCode}`);
  fs.writeFileSync(dspTsPath, dspTs, 'utf8');
  console.log('✓ Updated frontend/src/app/components/features/dispatch/dispatch.component.ts');
}

// 7. UPDATE vendors.component.html
const venHtmlPath = 'frontend/src/app/components/features/vendors/vendors.component.html';
let venHtml = fs.readFileSync(venHtmlPath, 'utf8');
venHtml = venHtml.replace(/<span class="btn-label-desktop">Columns<\/span>/g, `<span>Columns ({{ visibleColumnsCount }})</span>`);
fs.writeFileSync(venHtmlPath, venHtml, 'utf8');
console.log('✓ Updated frontend/src/app/components/features/vendors/vendors.component.html');

// 8. UPDATE salaries.component.html & salaries.component.ts
const salHtmlPath = 'frontend/src/app/components/features/salaries/salaries.component.html';
let salHtml = fs.readFileSync(salHtmlPath, 'utf8');
salHtml = salHtml.replace(/<i class="bi bi-layout-three-columns me-1"><\/i>Columns ▾/g, `<i class="bi bi-layout-three-columns me-1"></i><span>Columns ({{ visibleColumnsCount }})</span>`);
fs.writeFileSync(salHtmlPath, salHtml, 'utf8');
console.log('✓ Updated frontend/src/app/components/features/salaries/salaries.component.html');

const salTsPath = 'frontend/src/app/components/features/salaries/salaries.component.ts';
let salTs = fs.readFileSync(salTsPath, 'utf8');
if (!salTs.includes('get visibleColumnsCount(): number')) {
  const helperCode = `
  get visibleColumnsCount(): number {
    return this.defaultColumns.filter(col => this.isColumnVisible('salaries', col)).length;
  }
`;
  salTs = salTs.replace(/export class SalariesComponent[^{]*{/, `$&${helperCode}`);
  fs.writeFileSync(salTsPath, salTs, 'utf8');
  console.log('✓ Updated frontend/src/app/components/features/salaries/salaries.component.ts');
}

// 9. UPDATE sales.component.html & sales.component.ts
const salesHtmlPath = 'frontend/src/app/components/features/sales/sales.component.html';
let salesHtml = fs.readFileSync(salesHtmlPath, 'utf8');
salesHtml = salesHtml.replace(/<span>Columns<\/span>/g, `<span>Columns ({{ visibleColumnsCount }})</span>`);
fs.writeFileSync(salesHtmlPath, salesHtml, 'utf8');
console.log('✓ Updated frontend/src/app/components/features/sales/sales.component.html');

const salesTsPath = 'frontend/src/app/components/features/sales/sales.component.ts';
let salesTs = fs.readFileSync(salesTsPath, 'utf8');
if (!salesTs.includes('get visibleColumnsCount(): number')) {
  const helperCode = `
  get visibleColumnsCount(): number {
    return this.columnsConfig.filter(c => c.visible).length;
  }
`;
  salesTs = salesTs.replace(/export class SalesComponent[^{]*{/, `$&${helperCode}`);
  fs.writeFileSync(salesTsPath, salesTs, 'utf8');
  console.log('✓ Updated frontend/src/app/components/features/sales/sales.component.ts');
}

// 10. UPDATE drivers.component.html & drivers.component.ts
const drivHtmlPath = 'frontend/src/app/components/features/drivers/drivers.component.html';
let drivHtml = fs.readFileSync(drivHtmlPath, 'utf8');
drivHtml = drivHtml.replace(/<span>Columns<\/span>/g, `<span>Columns ({{ visibleColumnsCount }})</span>`);
fs.writeFileSync(drivHtmlPath, drivHtml, 'utf8');
console.log('✓ Updated frontend/src/app/components/features/drivers/drivers.component.html');

const drivTsPath = 'frontend/src/app/components/features/drivers/drivers.component.ts';
let drivTs = fs.readFileSync(drivTsPath, 'utf8');
if (!drivTs.includes('get visibleColumnsCount(): number')) {
  const helperCode = `
  get visibleColumnsCount(): number {
    return this.defaultColumns.filter(c => this.isColumnVisible('drivers', c)).length;
  }
`;
  drivTs = drivTs.replace(/export class DriversComponent[^{]*{/, `$&${helperCode}`);
  fs.writeFileSync(drivTsPath, drivTs, 'utf8');
  console.log('✓ Updated frontend/src/app/components/features/drivers/drivers.component.ts');
}

console.log('=== ALL COMPONENTS SYNCHRONIZED TO GOLD STANDARD REFERENCE ===');

