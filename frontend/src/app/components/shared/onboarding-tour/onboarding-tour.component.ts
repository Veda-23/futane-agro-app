import { Component, EventEmitter, Input, OnChanges, Output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-onboarding-tour',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *ngIf="!dismissed"
         role="region"
         aria-label="Quick Start Tour"
         style="margin: 12px 20px 0; padding: 12px 16px; border-radius: 10px; border: 1px solid var(--border-subtle, #d1fae5); background: var(--surface-card, #ffffff); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
      <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
        <span style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 8px; background: #0B6B50; color: #ffffff; font-size: 14px;">
          <i class="bi bi-compass"></i>
        </span>
        <div>
          <div style="font-size: 13px; font-weight: 700; color: var(--text-primary, #0f172a);">Welcome to Futane Agro ERP — Quick Start</div>
          <div style="font-size: 12px; color: var(--text-secondary, #475569);">Jump to core modules or press <strong>Ctrl+K</strong> anytime to search.</div>
        </div>
      </div>

      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <button *ngFor="let step of steps; let i = index"
                type="button"
                (click)="goTo(step.tab)"
                [title]="'Open ' + step.label"
                style="padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border-subtle, #cbd5e1); background: var(--surface-secondary, #f8fafc); color: var(--text-primary, #0f172a); font-size: 12px; font-weight: 600; cursor: pointer;">
          {{ i + 1 }}. {{ step.label }}
        </button>
        <button type="button"
                (click)="skip()"
                title="Dismiss quick start checklist"
                style="padding: 5px 10px; border-radius: 6px; border: none; background: transparent; color: var(--text-muted, #64748b); font-size: 12px; font-weight: 600; cursor: pointer;">
          Skip tour
        </button>
      </div>
    </div>
  `
})
export class OnboardingTourComponent implements OnChanges {
  @Input() username = '';
  @Output() navigateTab = new EventEmitter<string>();

  dismissed = true;
  readonly steps = [
    { tab: 'dashboard', label: 'Dashboard' },
    { tab: 'parties', label: 'Parties' },
    { tab: 'sales', label: 'Sales & GST' },
    { tab: 'reports', label: 'Reports' }
  ];

  ngOnChanges(): void {
    const key = this.storageKey();
    this.dismissed = localStorage.getItem(key) === '1';
  }

  goTo(tab: string): void {
    this.navigateTab.emit(tab);
  }

  skip(): void {
    this.dismissed = true;
    try {
      localStorage.setItem(this.storageKey(), '1');
    } catch {}
  }

  private storageKey(): string {
    return 'futane_onboarding_done_' + (this.username || 'user').toLowerCase();
  }
}
