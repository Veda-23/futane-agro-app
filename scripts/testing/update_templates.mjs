import fs from 'fs';
import path from 'path';

function updateEmployees() {
  const filePath = 'frontend/src/app/components/features/employees/employees.component.html';
  let html = fs.readFileSync(filePath, 'utf8');

  // 1. Remove glass-panel table-surface
  html = html.replace('<div class="glass-panel table-surface">\r\n', '');
  html = html.replace('<div class="glass-panel table-surface">\n', '');

  // 2. Remove matching closing </div> at end of table section
  const closingMarker = '      </div>\r\n    </div>\r\n\r\n  </div>\r\n\r\n  <!-- ── 11. SLIDE-OVER DRAWER';
  const closingMarkerLf = '      </div>\n    </div>\n\n  </div>\n\n  <!-- ── 11. SLIDE-OVER DRAWER';
  if (html.includes(closingMarker)) {
    html = html.replace(closingMarker, '      </div>\r\n    </div>\r\n\r\n  <!-- ── 11. SLIDE-OVER DRAWER');
  } else if (html.includes(closingMarkerLf)) {
    html = html.replace(closingMarkerLf, '      </div>\n    </div>\n\n  <!-- ── 11. SLIDE-OVER DRAWER');
  }

  // 3. Move density toggle into right group and unify Columns label
  const oldToolbarRightRegex = /<!-- Density Switcher -->[\s\S]*?<!-- Columns Visibility Dropdown -->[\s\S]*?<span>Columns<\/span>\s*<span class="badge-count ms-1">\{\{\s*visibleColumnCount\s*\}\}<\/span>\s*<\/button>/;
  const newToolbarRight = `<!-- Right Controls: Density & Columns -->
      <div class="toolbar-right-controls d-flex align-items-center gap-2 ms-auto">
        <!-- Density Switcher -->
        <div class="density-group" role="group" aria-label="Table Density">
          <button 
            type="button" 
            class="density-btn" 
            [class.active]="tableDensity === 'compact'" 
            (click)="setDensity('compact')" 
            title="Compact row density">
            <i class="bi bi-view-list"></i>
          </button>
          <button 
            type="button" 
            class="density-btn" 
            [class.active]="tableDensity === 'normal'" 
            (click)="setDensity('normal')" 
            title="Comfortable row density">
            <i class="bi bi-distribute-vertical"></i>
          </button>
          <button 
            type="button" 
            class="density-btn" 
            [class.active]="tableDensity === 'spacious'" 
            (click)="setDensity('spacious')" 
            title="Spacious row density">
            <i class="bi bi-arrows-expand"></i>
          </button>
        </div>

        <!-- Columns Visibility Dropdown -->
        <div class="columns-dropdown-wrap" (click)="$event.stopPropagation()">
          <button 
            type="button" 
            class="btn btn-secondary btn-action-compact" 
            (click)="toggleColDropdown('employees', $event)" 
            title="Toggle visible table columns">
            <i class="bi bi-layout-three-columns me-1"></i>
            <span>Columns ({{ visibleColumnCount }})</span>
          </button>`;

  if (oldToolbarRightRegex.test(html)) {
    html = html.replace(oldToolbarRightRegex, newToolbarRight);
    // Also close the new toolbar-right-controls div after columns dropdown
    html = html.replace(/<\/div>\s*<\/div>\s*<!-- ── 6\. BULK/, '</div>\n      </div>\n    </div>\n\n    <!-- ── 6. BULK');
    console.log('Successfully updated employees.component.html');
  } else {
    console.warn('Regex did not match in employees.component.html');
  }

  fs.writeFileSync(filePath, html, 'utf8');
}

function updateInventory() {
  const filePath = 'frontend/src/app/components/features/inventory/inventory.component.html';
  let html = fs.readFileSync(filePath, 'utf8');

  // Remove wrapper
  html = html.replace('<div class="glass-panel table-panel-card inv-main-panel">\r\n', '');
  html = html.replace('<div class="glass-panel table-panel-card inv-main-panel">\n', '');

  const closingInv = '        </div>\r\n      </div>\r\n    </div>\r\n  </div>\r\n\r\n  <!-- ── 13. SLIDE-OVER DRAWER';
  const closingInvLf = '        </div>\n      </div>\n    </div>\n  </div>\n\n  <!-- ── 13. SLIDE-OVER DRAWER';
  if (html.includes(closingInv)) {
    html = html.replace(closingInv, '        </div>\r\n      </div>\r\n    </div>\r\n\r\n  <!-- ── 13. SLIDE-OVER DRAWER');
  } else if (html.includes(closingInvLf)) {
    html = html.replace(closingInvLf, '        </div>\n      </div>\n    </div>\n\n  <!-- ── 13. SLIDE-OVER DRAWER');
  }

  // Ensure Columns label is Columns ({{ visibleColumnsCount }})
  html = html.replace(/<span>Columns\s*(?:\(\d+\))?<\/span>/g, '<span>Columns ({{ visibleColumnsCount }})</span>');
  html = html.replace(/<span>Cols<\/span>/g, '<span>Columns ({{ visibleColumnsCount }})</span>');

  fs.writeFileSync(filePath, html, 'utf8');
  console.log('Successfully updated inventory.component.html');
}

function updateExpenses() {
  const filePath = 'frontend/src/app/components/features/expenses/expenses.component.html';
  let html = fs.readFileSync(filePath, 'utf8');

  // Remove wrapper
  html = html.replace(/<section class="expenses-table-card" \*ngIf="!hasError">[\r\n]*/, '');
  html = html.replace(/<\/div>\s*<\/section>\s*<\/div>\s*<!-- ==========================================\s*SIDE DRAWER FOR EXPENSE FORM/, '</div>\n  </div>\n\n<!-- ==========================================\n     SIDE DRAWER FOR EXPENSE FORM');

  // Ensure Columns label
  html = html.replace(/<span>Cols<\/span>/g, '<span>Columns ({{ visibleColumnsCount }})</span>');
  html = html.replace(/<span>Columns<\/span>/g, '<span>Columns ({{ visibleColumnsCount }})</span>');

  fs.writeFileSync(filePath, html, 'utf8');
  console.log('Successfully updated expenses.component.html');
}

function updateBank() {
  const filePath = 'frontend/src/app/components/features/bank/bank.component.html';
  let html = fs.readFileSync(filePath, 'utf8');

  // Remove wrapper
  html = html.replace(/<section class="bank-table-card" \*ngIf="!hasError">[\r\n]*/, '');
  html = html.replace(/<\/div>\s*<\/section>\s*<\/div>\s*<!-- ==========================================\s*SIDE DRAWER FOR BANK TRANSACTION FORM/, '</div>\n  </div>\n\n<!-- ==========================================\n     SIDE DRAWER FOR BANK TRANSACTION FORM');

  // Ensure Columns label
  html = html.replace(/<span>Cols<\/span>/g, '<span>Columns ({{ visibleColumnsCount }})</span>');
  html = html.replace(/<span>Columns<\/span>/g, '<span>Columns ({{ visibleColumnsCount }})</span>');

  fs.writeFileSync(filePath, html, 'utf8');
  console.log('Successfully updated bank.component.html');
}

function updateParty() {
  const filePath = 'frontend/src/app/components/features/party/party.component.html';
  let html = fs.readFileSync(filePath, 'utf8');

  // Remove wrapper
  html = html.replace(/<div class="party-table-card">[\r\n]*/, '');
  html = html.replace(/<\/div>\s*<\/div>\s*<\/div>\s*<!-- 9\. SLIDE-IN DETAIL \/ EDIT DRAWER -->/, '</div>\n    </div>\n\n  <!-- 9. SLIDE-IN DETAIL / EDIT DRAWER -->');

  // Ensure Columns label
  html = html.replace(/<span>Columns\s*\(\d+\)<\/span>/g, '<span>Columns ({{ visibleColumnsCount }})</span>');
  html = html.replace(/<span>Cols<\/span>/g, '<span>Columns ({{ visibleColumnsCount }})</span>');

  fs.writeFileSync(filePath, html, 'utf8');
  console.log('Successfully updated party.component.html');
}

updateEmployees();
updateInventory();
updateExpenses();
updateBank();
updateParty();

