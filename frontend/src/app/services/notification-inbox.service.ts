import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface InboxNotification {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  createdAt: Date;
  read: boolean;
  route?: string;
}

/**
 * Bounded (max 50) in-memory Notification Inbox store.
 * Complements toast popups so users never miss alerts that auto-dismissed.
 */
@Injectable({ providedIn: 'root' })
export class NotificationInboxService {
  private static readonly MAX_ITEMS = 50;
  private readonly itemsSubject = new BehaviorSubject<InboxNotification[]>([]);
  readonly items$ = this.itemsSubject.asObservable();

  push(title: string, message: string, level: InboxNotification['level'] = 'info', route?: string): void {
    const nextItem: InboxNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      message,
      level,
      createdAt: new Date(),
      read: false,
      route
    };
    const updated = [nextItem, ...this.itemsSubject.value].slice(0, NotificationInboxService.MAX_ITEMS);
    this.itemsSubject.next(updated);
  }

  markAsRead(id: string): void {
    this.itemsSubject.next(
      this.itemsSubject.value.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }

  markAllRead(): void {
    this.itemsSubject.next(this.itemsSubject.value.map((n) => ({ ...n, read: true })));
  }

  clearAll(): void {
    this.itemsSubject.next([]);
  }

  get unreadCount(): number {
    return this.itemsSubject.value.filter((n) => !n.read).length;
  }
}
