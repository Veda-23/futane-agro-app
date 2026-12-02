const fs = require('fs');
const path = require('path');

const filePath = path.resolve('frontend/src/app/services/notification.service.ts');
let content = fs.readFileSync(filePath, 'utf8');

content = content.replace(
  "import { Injectable } from '@angular/core';",
  "import { Injectable, Optional } from '@angular/core';\nimport { TranslateService } from '../translate.service';"
);

content = content.replace(
  "constructor() {}",
  `constructor(@Optional() private translateService?: TranslateService) {}

  private t(key: string, fallback: string): string {
    return this.translateService ? this.translateService.translate(key) : fallback;
  }`
);

content = content.replace(
  "showSuccess(message: string = 'Operation completed.') {\n    this.success('Action completed', message);\n  }",
  `showSuccess(message: string = '') {
    this.success(this.t('toast.action_completed', 'Action completed'), message || this.t('toast.operation_completed', 'Operation completed.'));
  }`
);

content = content.replace(
  "showSaveSuccess(message: string = 'Record added to database.') {\n    this.success('Record saved', message);\n  }",
  `showSaveSuccess(message: string = '') {
    this.success(this.t('toast.record_saved', 'Record saved'), message || this.t('toast.record_added_db', 'Record added to database.'));
  }`
);

content = content.replace(
  "showUpdateSuccess(message: string = 'Changes saved to database.') {\n    this.success('Record updated', message);\n  }",
  `showUpdateSuccess(message: string = '') {
    this.success(this.t('toast.record_updated', 'Record updated'), message || this.t('toast.changes_saved_db', 'Changes saved to database.'));
  }`
);

content = content.replace(
  "showDeleteSuccess(message: string = 'Record removed from database.') {\n    this.success('Record deleted', message);\n  }",
  `showDeleteSuccess(message: string = '') {
    this.success(this.t('toast.record_deleted', 'Record deleted'), message || this.t('toast.record_removed_db', 'Record removed from database.'));
  }`
);

content = content.replace(
  "async showDeleteConfirm(title: string = 'Delete record?', text: string = 'This action cannot be undone.'): Promise<boolean> {\n    return this.confirmAction(title, text, 'Yes, Delete');\n  }",
  `async showDeleteConfirm(title?: string, text?: string): Promise<boolean> {
    return this.confirmAction(
      title || this.t('toast.delete_confirm_title', 'Delete record?'),
      text || this.t('toast.delete_confirm_text', 'This action cannot be undone.'),
      this.t('toast.yes_delete', 'Yes, Delete')
    );
  }`
);

content = content.replace(
  "title: 'Validation error',\n      text: message,\n      confirmButtonColor: '#f59e0b',\n      confirmButtonText: 'Fix issue',",
  `title: this.t('toast.validation_error', 'Validation error'),
      text: message,
      confirmButtonColor: '#f59e0b',
      confirmButtonText: this.t('toast.fix_issue', 'Fix issue'),`
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully updated notification.service.ts with i18n!');
