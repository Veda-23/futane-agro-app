import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface VersionHistoryEntry {
  id: string;
  action: string;
  actor: string;
  timestamp: string | Date;
  details?: string;
}

/**
 * Lightweight, read-only Version / Activity History drawer reusing existing AuditLog data.
 * Zero extra schema or npm dependencies.
 */
@Component({
  selector: 'app-version-history',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="open" class="vh-backdrop" (click)="close.emit()">
      <aside class="vh-drawer" role="dialog" aria-label="Version history" (click)="$event.stopPropagation()">
        <header class="vh-header">
          <div>
            <h3>{{ title }}</h3>
            <small *ngIf="recordLabel">{{ recordLabel }}</small>
          </div>
          <button type="button" class="vh-close" (click)="close.emit()" aria-label="Close history">
            <i class="bi bi-x-lg"></i>
          </button>
        </header>

        <div class="vh-body">
          <div *ngIf="entries.length === 0" class="vh-empty">
            <i class="bi bi-clock-history"></i>
            <span>No change history recorded yet.</span>
          </div>

          <ol *ngIf="entries.length > 0" class="vh-timeline">
            <li *ngFor="let entry of entries; trackBy: trackById" class="vh-item">
              <div class="vh-dot"></div>
              <div class="vh-content">
                <div class="vh-top">
                  <strong>{{ entry.action }}</strong>
                  <time>{{ entry.timestamp | date:'medium' }}</time>
                </div>
                <div class="vh-actor">by {{ entry.actor || 'System' }}</div>
                <p *ngIf="entry.details" class="vh-details">{{ entry.details }}</p>
              </div>
            </li>
          </ol>
        </div>
      </aside>
    </div>
  `,
  styles: [`
    .vh-backdrop {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.35);
      display: flex; justify-content: flex-end; z-index: 1060;
    }
    .vh-drawer {
      width: min(400px, 92vw); height: 100%; background: var(--bg-card, #fff);
      border-left: 1px solid var(--border-card, #e2e8f0); display: flex; flex-direction: column;
      box-shadow: -8px 0 28px rgba(0, 0, 0, 0.14);
    }
    .vh-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 1rem 1.15rem; border-bottom: 1px solid var(--border-card, #e2e8f0);
    }
    .vh-header h3 { margin: 0; font-size: 1rem; font-weight: 700; }
    .vh-header small { opacity: 0.7; font-size: 0.78rem; }
    .vh-close { background: none; border: 0; cursor: pointer; font-size: 1rem; color: inherit; }
    .vh-body { overflow-y: auto; padding: 1rem 1.15rem; flex: 1; }
    .vh-empty {
      display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
      padding: 3rem 1rem; opacity: 0.7; font-size: 0.88rem;
    }
    .vh-timeline { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 1rem; }
    .vh-item { display: flex; gap: 0.75rem; align-items: flex-start; }
    .vh-dot { width: 10px; height: 10px; border-radius: 50%; background: #059669; margin-top: 5px; flex-shrink: 0; }
    .vh-content { flex: 1; min-width: 0; }
    .vh-top { display: flex; justify-content: space-between; gap: 0.5rem; font-size: 0.84rem; }
    .vh-top time { font-size: 0.72rem; opacity: 0.65; white-space: nowrap; }
    .vh-actor { font-size: 0.76rem; opacity: 0.75; margin-top: 0.15rem; }
    .vh-details { font-size: 0.78rem; margin: 0.35rem 0 0; opacity: 0.85; overflow-wrap: break-word; }
  `]
})
export class VersionHistoryComponent {
  @Input() open = false;
  @Input() title = 'Version History';
  @Input() recordLabel = '';
  @Input() entries: VersionHistoryEntry[] = [];
  @Output() close = new EventEmitter<void>();

  trackById(_: number, item: VersionHistoryEntry): string {
    return item.id;
  }
}
