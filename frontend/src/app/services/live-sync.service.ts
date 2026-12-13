import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject, Subscription, interval } from 'rxjs';
import { debounceTime, filter, map, shareReplay } from 'rxjs/operators';
import { WebSocketService, RealtimeUpdate } from './websocket.service';

export type SyncState = 'live' | 'syncing' | 'offline';

/**
 * Centralized, 8GB-RAM-friendly auto-refresh coordinator.
 *
 * - Listens to STOMP WebSocket `/topic/updates` events (debounced 400ms).
 * - Runs a lightweight 60s fallback timer ONLY when `isAuthenticated` is true
 *   and `document.visibilityState === 'visible'`.
 * - Only triggers refreshes for the currently active tab (`activeTab`) or
 *   directly impacted modules, preventing background HTTP storms.
 */
@Injectable({ providedIn: 'root' })
export class LiveSyncService implements OnDestroy {
  private isAuthenticated = false;
  private activeTab = 'dashboard';

  private syncStateSubject = new BehaviorSubject<SyncState>('live');
  private lastSyncedAtSubject = new BehaviorSubject<Date>(new Date());
  private moduleRefreshSubject = new Subject<string>();
  private subs = new Subscription();

  public syncState$: Observable<SyncState> = this.syncStateSubject.asObservable().pipe(
    shareReplay({ bufferSize: 1, refCount: true })
  );
  public lastSyncedAt$: Observable<Date> = this.lastSyncedAtSubject.asObservable().pipe(
    shareReplay({ bufferSize: 1, refCount: true })
  );

  constructor(private wsService: WebSocketService) {
    this.subs.add(
      this.wsService.connected$.subscribe(connected => {
        if (this.syncStateSubject.value !== 'syncing') {
          this.syncStateSubject.next(connected ? 'live' : 'offline');
        }
      })
    );

    this.subs.add(
      this.wsService.updates$
        .pipe(
          filter(() => this.isAuthenticated),
          debounceTime(400)
        )
        .subscribe((update: RealtimeUpdate) => {
          this.dispatchForModule(update?.module || '');
          this.markSynced();
        })
    );

    // Gentle 60s visibility- and auth-guarded fallback refresh for active tab only
    this.subs.add(
      interval(60000)
        .pipe(
          filter(() => this.isAuthenticated && typeof document !== 'undefined' && document.visibilityState === 'visible')
        )
        .subscribe(() => {
          if (this.activeTab) {
            this.moduleRefreshSubject.next(this.activeTab);
            this.markSynced();
          }
        })
    );
  }

  setAuthenticated(auth: boolean): void {
    this.isAuthenticated = auth;
    if (!auth) {
      this.syncStateSubject.next('offline');
    } else {
      this.syncStateSubject.next('live');
      this.markSynced();
    }
  }

  setActiveTab(tab: string): void {
    this.activeTab = (tab || 'dashboard').toLowerCase().trim();
  }

  markSyncing(): void {
    this.syncStateSubject.next('syncing');
  }

  markSynced(): void {
    this.lastSyncedAtSubject.next(new Date());
    this.syncStateSubject.next('live');
  }

  triggerActiveTabRefresh(): void {
    if (!this.isAuthenticated) return;
    this.markSyncing();
    this.moduleRefreshSubject.next(this.activeTab);
    setTimeout(() => this.markSynced(), 500);
  }

  /**
   * Subscribe inside any feature component to silently reload when its module
   * receives a WebSocket update or active-tab sync tick.
   */
  onModuleRefresh(moduleKey: string): Observable<void> {
    const normalized = moduleKey.toLowerCase().trim();
    return this.moduleRefreshSubject.asObservable().pipe(
      filter(target => this.isAuthenticated && (target === normalized || target === '*')),
      map(() => void 0)
    );
  }

  private dispatchForModule(rawModule: string): void {
    const mod = rawModule.toLowerCase().trim();
    const mapTargets: { [key: string]: string[] } = {
      production: ['production', 'monthly-production', 'inventory', 'dashboard'],
      ppd: ['production', 'inventory', 'dashboard'],
      ppm: ['monthly-production', 'production', 'dashboard'],
      inventory: ['inventory', 'dashboard'],
      raw_material: ['raw-materials', 'inventory', 'dashboard'],
      'raw-materials': ['raw-materials', 'inventory', 'dashboard'],
      sales: ['sales', 'invoices', 'inventory', 'dashboard'],
      invoice: ['invoices', 'sales', 'dashboard'],
      invoices: ['invoices', 'sales', 'dashboard'],
      payment: ['payments', 'sales', 'invoices', 'bank', 'dashboard'],
      payments: ['payments', 'sales', 'invoices', 'bank', 'dashboard'],
      dispatch: ['dispatch', 'sales', 'transports', 'dashboard'],
      transport: ['transports', 'drivers', 'dashboard'],
      transports: ['transports', 'drivers', 'dashboard'],
      driver: ['drivers', 'transports'],
      drivers: ['drivers', 'transports'],
      party: ['parties', 'sales', 'payments'],
      parties: ['parties', 'sales', 'payments'],
      vendor: ['vendors', 'raw-materials'],
      vendors: ['vendors', 'raw-materials'],
      expense: ['expenses', 'bank', 'dashboard'],
      expenses: ['expenses', 'bank', 'dashboard'],
      salary: ['salaries', 'employees', 'expenses', 'dashboard'],
      salaries: ['salaries', 'employees', 'expenses', 'dashboard'],
      employee: ['employees', 'salaries'],
      employees: ['employees', 'salaries'],
      machine: ['machines', 'production'],
      machines: ['machines', 'production'],
      bank: ['bank', 'dashboard'],
      audit: ['audit-logs'],
    };

    const targets = mapTargets[mod] || [this.activeTab];
    for (const t of targets) {
      if (t === this.activeTab) {
        this.moduleRefreshSubject.next(t);
      }
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
