const fs = require('fs');

// 1. Wrap party.component.html dossier-modal-container inside dossier-modal-backdrop
let pHtml = fs.readFileSync('frontend/src/app/components/features/party/party.component.html', 'utf8');
pHtml = pHtml.replace(
  /<div class="dossier-modal-backdrop" \*ngIf="showDossierModal && selectedPartyForDossier" \(click\)="closePartyDossier\(\)" aria-hidden="true"><\/div>\s*<div class="dossier-modal-container" \*ngIf="showDossierModal && selectedPartyForDossier"/,
  '<div class="dossier-modal-backdrop" *ngIf="showDossierModal && selectedPartyForDossier" (click)="closePartyDossier()">\n  <div class="dossier-modal-container" (click)="$event.stopPropagation()"'
);
pHtml = pHtml.replace(
  /(Print Official Dossier\s*<\/button>\s*<\/div>\s*<\/div>\s*<\/div>)/,
  '$1\n  </div>'
);
fs.writeFileSync('frontend/src/app/components/features/party/party.component.html', pHtml, 'utf8');
console.log('Wrapped party.component.html');

// 2. Remove legacy fixed/translate(-50%,-50%) & dossier-appear from component CSS files
for (const file of [
  'frontend/src/app/components/features/party/party.component.css',
  'frontend/src/app/components/features/production/production.component.css',
  'frontend/src/app/components/features/payments/payments.component.css',
  'frontend/src/app/components/features/transports/transports.component.css',
  'frontend/src/app/components/features/raw-materials/raw-materials.component.css',
  'frontend/src/app/components/features/sales/sales.component.css'
]) {
  let c = fs.readFileSync(file, 'utf8');
  c = c.replace(/animation:\s*dossier-appear[^;]*!important;/g, 'animation: none !important;');
  c = c.replace(/left:\s*50%\s*!important;\s*\r?\n\s*transform:\s*translate\(-50%,\s*-50%\)\s*!important;/g, 'left: auto !important;\n  transform: none !important;');
  fs.writeFileSync(file, c, 'utf8');
  console.log('Cleaned:', file);
}
