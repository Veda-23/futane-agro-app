import { Injectable, OnDestroy } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

/**
 * Implement on any ERP form component that holds unsaved user edits
 * (e.g. Sales, Invoices, Production, Party, Employees, Settings).
 */
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/**
 * Angular functional route guard preventing accidental navigation away from dirty forms.
 */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (component && typeof component.hasUnsavedChanges === 'function' && component.hasUnsavedChanges()) {
    return window.confirm('You have unsaved changes. Leave this page and discard them?');
  }
  return true;
};

/**
 * Lightweight browser tab-close / refresh guard (`beforeunload`).
 * Call `setDirty(true)` when a form becomes dirty and `setDirty(false)` on save/cancel.
 */
@Injectable({ providedIn: 'root' })
export class UnsavedChangesService implements OnDestroy {
  private readonly dirtySources = new Set<string>();
  private listenerAttached = false;

  private readonly onBeforeUnload = (event: BeforeUnloadEvent): string | undefined => {
    if (this.dirtySources.size === 0) {
      return undefined;
    }
    event.preventDefault();
    event.returnValue = '';
    return '';
  };

  setDirty(sourceKey: string, isDirty: boolean): void {
    if (isDirty) {
      this.dirtySources.add(sourceKey);
      this.attach();
    } else {
      this.dirtySources.delete(sourceKey);
      if (this.dirtySources.size === 0) {
        this.detach();
      }
    }
  }

  hasAnyDirty(): boolean {
    return this.dirtySources.size > 0;
  }

  clearAll(): void {
    this.dirtySources.clear();
    this.detach();
  }

  private attach(): void {
    if (!this.listenerAttached && typeof window !== 'undefined') {
      window.addEventListener('beforeunload', this.onBeforeUnload);
      this.listenerAttached = true;
    }
  }

  private detach(): void {
    if (this.listenerAttached && typeof window !== 'undefined') {
      window.removeEventListener('beforeunload', this.onBeforeUnload);
      this.listenerAttached = false;
    }
  }

  ngOnDestroy(): void {
    this.detach();
  }
}
