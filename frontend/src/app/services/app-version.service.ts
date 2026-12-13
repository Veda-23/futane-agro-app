import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subscription, interval, of } from 'rxjs';
import { catchError, shareReplay, tap } from 'rxjs/operators';
import { APP_BUILD_INFO } from '../../environments/version';

export interface ServerBuildInfo {
  build?: {
    version?: string;
    time?: string;
  };
  git?: {
    branch?: string;
    commit?: {
      id?: string | { abbrev?: string };
    };
  };
}

export interface MaintenanceStatus {
  enabled: boolean;
  message: string;
  updatedBy?: string;
  updatedAt?: string | null;
}

/**
 * Tracks client build metadata, polls /actuator/info for server version changes,
 * and polls /api/system/maintenance for Super Admin maintenance banners.
 */
@Injectable({ providedIn: 'root' })
export class AppVersionService implements OnDestroy {
  readonly clientInfo = APP_BUILD_INFO;

  private updateAvailableSubject = new BehaviorSubject<boolean>(false);
  readonly updateAvailable$ = this.updateAvailableSubject.asObservable();

  private maintenanceSubject = new BehaviorSubject<MaintenanceStatus>({
    enabled: false,
    message: 'Update in progress, please save your work'
  });
  readonly maintenance$ = this.maintenanceSubject.asObservable();

  private serverInfoCache$: Observable<ServerBuildInfo | null> | null = null;
  private pollSub: Subscription | null = null;

  constructor(private http: HttpClient) {}

  getServerInfo(forceRefresh = false): Observable<ServerBuildInfo | null> {
    if (!this.serverInfoCache$ || forceRefresh) {
      this.serverInfoCache$ = this.http.get<ServerBuildInfo>('/actuator/info').pipe(
        tap(info => this.evaluateVersionMismatch(info)),
        catchError(() => of(null)),
        shareReplay({ bufferSize: 1, refCount: true })
      );
    }
    return this.serverInfoCache$;
  }

  refreshMaintenanceStatus(): Observable<MaintenanceStatus | null> {
    return this.http.get<MaintenanceStatus>('/api/system/maintenance').pipe(
      tap(status => {
        if (status) {
          this.maintenanceSubject.next(status);
        }
      }),
      catchError(() => of(null))
    );
  }

  setMaintenanceStatus(enabled: boolean, message?: string): Observable<MaintenanceStatus> {
    return this.http.post<MaintenanceStatus>('/api/system/maintenance', { enabled, message }).pipe(
      tap(status => {
        if (status) {
          this.maintenanceSubject.next(status);
        }
      })
    );
  }

  startPolling(isAuthenticatedFn: () => boolean): void {
    if (this.pollSub) return;

    if (isAuthenticatedFn()) {
      this.getServerInfo(true).subscribe();
      this.refreshMaintenanceStatus().subscribe();
    }

    // Check every 3 minutes, strictly guarded by isAuthenticated
    this.pollSub = interval(180000).subscribe(() => {
      if (!isAuthenticatedFn()) return;
      this.getServerInfo(true).subscribe();
      this.refreshMaintenanceStatus().subscribe();
    });
  }

  private evaluateVersionMismatch(info: ServerBuildInfo | null): void {
    if (!info || !info.build?.version) return;
    const serverVer = info.build.version;
    const rawCommit = info.git?.commit?.id;
    const serverCommit = typeof rawCommit === 'string' ? rawCommit.slice(0, 8) : (rawCommit?.abbrev || '');

    const versionChanged = serverVer !== this.clientInfo.version;
    const commitChanged = Boolean(
      serverCommit &&
      this.clientInfo.commit &&
      this.clientInfo.commit !== 'unknown' &&
      !serverCommit.startsWith(this.clientInfo.commit) &&
      !this.clientInfo.commit.startsWith(serverCommit)
    );

    if (versionChanged || commitChanged) {
      this.updateAvailableSubject.next(true);
    }
  }

  reloadPage(): void {
    window.location.reload();
  }

  ngOnDestroy(): void {
    if (this.pollSub) {
      this.pollSub.unsubscribe();
      this.pollSub = null;
    }
  }
}
