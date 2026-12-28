import { Component, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { InboxNotification, NotificationInboxService } from '../../../services/notification-inbox.service';

@Component({
  selector: 'app-notification-inbox',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="inbox-anchor">
      <button
        type="button"
        class="inbox-trigger"
        (click)="open = !open"
        [attr.aria-expanded]="open"
        aria-label="Notification inbox">
        <i class="bi bi-bell"></i>
        <span *ngIf="inbox.unreadCount > 0" class="inbox-badge">{{ inbox.unreadCount > 99 ? '99+' : inbox.unreadCount }}</span>
      </button>

      <div *ngIf="open" class="inbox-panel" role="dialog" aria-label="Notifications">
        <div class="inbox-header">
          <strong>Notifications</strong>
          <div class="inbox-actions">
            <button type="button" (click)="inbox.markAllRead()" [disabled]="inbox.unreadCount === 0">Mark all read</button>
            <button type="button" (click)="inbox.clearAll()">Clear</button>
          </div>
        </div>

        <ng-container *ngIf="(inbox.items$ | async) as items">
          <div *ngIf="items.length === 0" class="inbox-empty">
            <i class="bi bi-bell-slash"></i>
            <span>You're all caught up.</span>
          </div>
          <div *ngIf="items.length > 0" class="inbox-list">
            <button
              type="button"
              class="inbox-item"
              *ngFor="let n of items; trackBy: trackById"
              [class.unread]="!n.read"
              (click)="select(n)">
              <span class="inbox-dot" [attr.data-level]="n.level"></span>
              <span class="inbox-copy">
                <span class="inbox-title">{{ n.title }}</span>
                <span class="inbox-msg">{{ n.message }}</span>
              </span>
            </button>
          </div>
        </ng-container>
      </div>
    </div>
  `,
  styles: [`
    .inbox-anchor { position: relative; display: inline-flex; }
    .inbox-trigger {
      position: relative; background: transparent; border: 1px solid var(--border-card, #e2e8f0);
      border-radius: 8px; padding: 0.4rem 0.6rem; cursor: pointer; color: inherit;
    }
    .inbox-badge {
      position: absolute; top: -6px; right: -6px; min-width: 18px; height: 18px;
      padding: 0 5px; border-radius: 999px; background: #dc2626; color: #fff;
      font-size: 0.7rem; font-weight: 700; display: inline-flex; align-items: center; justify-content: center;
    }
    .inbox-panel {
      position: absolute; right: 0; top: calc(100% + 8px); width: min(340px, 90vw);
      max-height: 400px; overflow: hidden; display: flex; flex-direction: column;
      background: var(--bg-card, #fff); border: 1px solid var(--border-card, #e2e8f0);
      border-radius: 12px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.16); z-index: 1050;
    }
    .inbox-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 0.65rem 0.85rem; border-bottom: 1px solid var(--border-card, #e2e8f0);
    }
    .inbox-actions { display: flex; gap: 0.5rem; }
    .inbox-actions button {
      background: none; border: 0; font-size: 0.75rem; color: #059669; cursor: pointer; padding: 0;
    }
    .inbox-actions button:disabled { opacity: 0.45; cursor: not-allowed; }
    .inbox-list { overflow-y: auto; display: flex; flex-direction: column; }
    .inbox-item {
      display: flex; gap: 0.6rem; align-items: flex-start; text-align: left; width: 100%;
      padding: 0.65rem 0.85rem; border: 0; border-bottom: 1px solid var(--border-card, #f1f5f9);
      background: transparent; cursor: pointer; color: inherit;
    }
    .inbox-item.unread { background: rgba(16, 185, 129, 0.06); }
    .inbox-dot { width: 8px; height: 8px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; background: #0284c7; }
    .inbox-dot[data-level='success'] { background: #16a34a; }
    .inbox-dot[data-level='warning'] { background: #d97706; }
    .inbox-dot[data-level='error'] { background: #dc2626; }
    .inbox-copy { display: flex; flex-direction: column; gap: 0.15rem; min-width: 0; }
    .inbox-title { font-size: 0.83rem; font-weight: 600; }
    .inbox-msg { font-size: 0.78rem; opacity: 0.8; overflow-wrap: break-word; }
    .inbox-empty {
      display: flex; flex-direction: column; align-items: center; gap: 0.35rem;
      padding: 2rem 1rem; opacity: 0.7; font-size: 0.85rem;
    }
  `]
})
export class NotificationInboxComponent {
  open = false;

  constructor(
    public inbox: NotificationInboxService,
    private el: ElementRef<HTMLElement>,
    private router: Router
  ) {}

  select(item: InboxNotification): void {
    this.inbox.markAsRead(item.id);
    if (item.route) {
      this.open = false;
      this.router.navigateByUrl(item.route);
    }
  }

  trackById(_: number, item: InboxNotification): string {
    return item.id;
  }

  @HostListener('document:click', ['$event'])
  onDocClick(event: MouseEvent): void {
    if (this.open && !this.el.nativeElement.contains(event.target as Node)) {
      this.open = false;
    }
  }
}
