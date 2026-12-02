const fs = require('fs');
const path = require('path');

const filePath = path.resolve('frontend/src/app/components/layout/header/header.component.html');
let content = fs.readFileSync(filePath, 'utf8');

content = content.replace(
  'placeholder="Search ERP records..."',
  '[placeholder]="\'header.omnisearch_placeholder\' | translate:currentLang"'
);
content = content.replace(
  'Quick Results',
  '{{ \'header.quick_results\' | translate:currentLang }}'
);
content = content.replace(
  'matches</span>',
  '{{ \'header.matches\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<span class="notif-title">Notifications & Alerts</span>',
  '<span class="notif-title">{{ \'header.notifications_alerts\' | translate:currentLang }}</span>'
);
content = content.replace(
  '{{ appNotifService.unreadCount }} new</span>',
  '{{ appNotifService.unreadCount }} {{ \'header.new\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<button class="notif-action-link" (click)="appNotifService.markAllRead()">Read All</button>',
  '<button class="notif-action-link" (click)="appNotifService.markAllRead()">{{ \'header.read_all\' | translate:currentLang }}</button>'
);
content = content.replace(
  '<button class="notif-action-link text-danger" (click)="appNotifService.clearAll()">Clear</button>',
  '<button class="notif-action-link text-danger" (click)="appNotifService.clearAll()">{{ \'header.clear\' | translate:currentLang }}</button>'
);
content = content.replace(
  'All caught up! No active alerts.',
  '{{ \'header.all_caught_up\' | translate:currentLang }}'
);
content = content.replace(
  '<span>Executive Reports</span>',
  '<span>{{ \'header.executive_reports\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<span>System Settings</span>',
  '<span>{{ \'header.system_settings\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<span>Database Studio (5433)</span>',
  '<span>{{ \'header.database_studio\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<span>Sign Out</span>',
  '<span>{{ \'header.sign_out\' | translate:currentLang }}</span>'
);
content = content.replace(
  '<div class="user-session-text" *ngIf="sessionDuration">Session: {{ sessionDuration }}</div>',
  '<div class="user-session-text" *ngIf="sessionDuration">{{ \'header.session\' | translate:currentLang }}: {{ sessionDuration }}</div>'
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully updated header.component.html with i18n!');
