import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { APP_BUILD_INFO } from '../../environments/version';

export type AdoptionEventType =
  | 'screen_opened'
  | 'form_submitted'
  | 'form_validation_failed'
  | 'error_shown'
  | 'report_generated'
  | 'export_clicked';

/**
 * Privacy-friendly adoption event tracker.
 * Sends ONLY eventType, screenName, optional fieldName, durationMs, success, and appVersion.
 * Never sends user names, user IDs, field values, or rupee amounts.
 */
@Injectable({ providedIn: 'root' })
export class AdoptionAnalyticsService {
  private enabled = true;

  constructor(private http: HttpClient) {}

  setEnabledLocally(val: boolean): void {
    this.enabled = val;
  }

  track(
    eventType: AdoptionEventType,
    screenName: string,
    opts?: { fieldName?: string; durationMs?: number; success?: boolean }
  ): void {
    if (!this.enabled) return;
    this.http
      .post(`${environment.apiUrl}/adoption/events`, {
        eventType,
        screenName,
        fieldName: opts?.fieldName || null,
        durationMs: opts?.durationMs ?? null,
        success: opts?.success ?? true,
        appVersion: APP_BUILD_INFO.version
      })
      .pipe(catchError(() => of(null)))
      .subscribe();
  }

  getSummary(days = 7): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/admin/adoption/summary`, { params: { days } });
  }

  toggleEnabled(enabled: boolean): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/admin/adoption/toggle`, { enabled });
  }
}
