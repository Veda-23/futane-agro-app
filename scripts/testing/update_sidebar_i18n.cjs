const fs = require('fs');
const path = require('path');

const filePath = path.resolve('frontend/src/app/components/layout/sidebar/sidebar.component.html');
let content = fs.readFileSync(filePath, 'utf8');

// Nav group labels
content = content.replace(
  '<div class="nav-group-label" *ngIf="!isCollapsed">Dashboard</div>',
  '<div class="nav-group-label" *ngIf="!isCollapsed">{{ \'nav.group.dashboard\' | translate:currentLang }}</div>'
);
content = content.replace(
  '<div class="nav-group-label" *ngIf="!isCollapsed">Operations</div>',
  '<div class="nav-group-label" *ngIf="!isCollapsed">{{ \'nav.group.operations\' | translate:currentLang }}</div>'
);
content = content.replace(
  '<div class="nav-group-label" *ngIf="!isCollapsed">Supply Chain</div>',
  '<div class="nav-group-label" *ngIf="!isCollapsed">{{ \'nav.group.supply_chain\' | translate:currentLang }}</div>'
);
content = content.replace(
  '<div class="nav-group-label" *ngIf="!isCollapsed">Finance</div>',
  '<div class="nav-group-label" *ngIf="!isCollapsed">{{ \'nav.group.finance\' | translate:currentLang }}</div>'
);
content = content.replace(
  '<div class="nav-group-label" *ngIf="!isCollapsed">Management</div>',
  '<div class="nav-group-label" *ngIf="!isCollapsed">{{ \'nav.group.management\' | translate:currentLang }}</div>'
);
content = content.replace(
  '<div class="nav-group-label" *ngIf="!isCollapsed && isSuperAdmin">Administration</div>',
  '<div class="nav-group-label" *ngIf="!isCollapsed && isSuperAdmin">{{ \'nav.group.administration\' | translate:currentLang }}</div>'
);

// Mobile bottom nav
content = content.replace(
  '<span class="mobile-nav-label">Home</span>',
  '<span class="mobile-nav-label">{{ \'mobile.nav.home\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<span class="mobile-nav-label">Sales</span>',
  '<span class="mobile-nav-label">{{ \'mobile.nav.sales\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<span class="mobile-nav-label">Production</span>',
  '<span class="mobile-nav-label">{{ \'mobile.nav.production\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<span class="mobile-nav-label">Parties</span>',
  '<span class="mobile-nav-label">{{ \'mobile.nav.parties\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<span class="mobile-nav-label">Reports</span>',
  '<span class="mobile-nav-label">{{ \'mobile.nav.reports\' | translate:currentLang }}</span>'
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully updated sidebar.component.html with i18n!');
