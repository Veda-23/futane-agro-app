import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Lightweight, zero-dependency offline indicator banner.
 * Warns factory operators immediately when Wi-Fi drops without caching
 * sensitive authenticated API data in a heavy service worker.
 */
@Component({
  selector: 'app-offline-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="!isOnline" class="net-banner net-offline" role="alert" aria-live="assertive">
      <i class="bi bi-wifi-off"></i>
      <span>You are offline. Financial and inventory saves are paused until connection returns.</span>
    </div>
    <div *ngIf="showBackOnline" class="net-banner net-online" role="status" aria-live="polite">
      <i class="bi bi-wifi"></i>
      <span>Connection restored — you are back online.</span>
    </div>
  `,
  styles: [`
    .net-banner {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.45rem 1rem;
      font-size: 0.85rem;
      font-weight: 600;
      text-align: center;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    }
    .net-offline {
      background: #92400e;
      color: #fffbeb;
    }
    .net-online {
      background: #065f46;
      color: #ecfdf5;
    }
  `]
})
export class OfflineBannerComponent implements OnInit, OnDestroy {
  isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  showBackOnline = false;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly handleOffline = (): void => {
    this.isOnline = false;
    this.showBackOnline = false;
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  };

  private readonly handleOnline = (): void => {
    this.isOnline = true;
    this.showBackOnline = true;
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
    }
    this.hideTimer = setTimeout(() => {
      this.showBackOnline = false;
      this.hideTimer = null;
    }, 2500);
  };

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('offline', this.handleOffline);
      window.addEventListener('online', this.handleOnline);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('offline', this.handleOffline);
      window.removeEventListener('online', this.handleOnline);
    }
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }
}
