const fs = require('fs');
const path = require('path');

// 1. Update sidebar.component.ts
const sidebarTsPath = path.resolve('frontend/src/app/components/layout/sidebar/sidebar.component.ts');
let sidebarTs = fs.readFileSync(sidebarTsPath, 'utf8');
if (!sidebarTs.includes('onPrefetchTab')) {
  sidebarTs = sidebarTs.replace(
    /@Output\(\)\s*onSwitchTab\s*=\s*new\s*EventEmitter<string>\(\);/,
    `@Output() onSwitchTab = new EventEmitter<string>();\n  @Output() onPrefetchTab = new EventEmitter<string>();\n\n  prefetchTab(tab: string) {\n    this.onPrefetchTab.emit(tab);\n  }`
  );
  fs.writeFileSync(sidebarTsPath, sidebarTs, 'utf8');
  console.log('Updated sidebar.component.ts with onPrefetchTab');
}

// 2. Update sidebar.component.html
const sidebarHtmlPath = path.resolve('frontend/src/app/components/layout/sidebar/sidebar.component.html');
let sidebarHtml = fs.readFileSync(sidebarHtmlPath, 'utf8');
sidebarHtml = sidebarHtml.replace(/\(click\)="switchTab\(([^)]+)\)"/g, `(mouseenter)="prefetchTab($1)" (click)="switchTab($1)"`);
fs.writeFileSync(sidebarHtmlPath, sidebarHtml, 'utf8');
console.log('Updated sidebar.component.html with mouseenter prefetching');

// 3. Update app.component.html
const appHtmlPath = path.resolve('frontend/src/app/app.component.html');
let appHtml = fs.readFileSync(appHtmlPath, 'utf8');
if (!appHtml.includes('(onPrefetchTab)')) {
  appHtml = appHtml.replace(
    /\(onSwitchTab\)="switchTab\(\$event\)"/,
    `(onSwitchTab)="switchTab($event)"\n      (onPrefetchTab)="prefetchTab($event)"`
  );
  fs.writeFileSync(appHtmlPath, appHtml, 'utf8');
  console.log('Updated app.component.html with onPrefetchTab binding');
}

// 4. Update app.component.ts
const appTsPath = path.resolve('frontend/src/app/app.component.ts');
let appTs = fs.readFileSync(appTsPath, 'utf8');
if (!appTs.includes('prefetchTab(tab: string)')) {
  const methodCode = `\n  prefetchTab(tab: string) {\n    if (!this.isAuthenticated || this.renderedTabs[tab]) return;\n    this.renderedTabs[tab] = true;\n    this.loadDataForTab(tab);\n  }\n`;
  appTs = appTs.replace(/switchTab\(tab: string\) \{/, `${methodCode}\n  switchTab(tab: string) {`);
  fs.writeFileSync(appTsPath, appTs, 'utf8');
  console.log('Updated app.component.ts with prefetchTab method');
}
