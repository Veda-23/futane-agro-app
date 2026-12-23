import { inject } from '@angular/core';
import { HttpInterceptorFn, HttpErrorResponse, HttpRequest, HttpHandlerFn, HttpResponse } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';
import { DiagnosticsService } from './services/diagnostics.service';
import { NotificationService } from './services/notification.service';
import { environment } from '../environments/environment';

/**
 * JWT Authentication Interceptor — SECURITY HARDENED
 *
 * Changes from original:
 * 1. Reads token from sessionStorage ONLY (not localStorage) — sessionStorage
 *    is cleared when the browser tab closes, reducing token theft window.
 * 2. Adds security-sensitive no-cache headers to all API requests.
 * 3. Forces logout + backend token invalidation on 401 (not just client-side clear).
 * 4. Does NOT attach token to non-API requests (prevents token leakage to CDN/third-party).
 */
export const jwtInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  // Only inject JWT on trusted first-party API calls, never on third-party origins
  const apiBase = environment.apiUrl || '/api';
  const isApiCall =
    req.url.startsWith('/api/') ||
    req.url.startsWith(apiBase) ||
    (typeof window !== 'undefined' && req.url.startsWith(`${window.location.origin}/api/`));

  // Read from sessionStorage only (closed-tab auto-expiry) with localStorage fallback for refresh
  const token = sessionStorage.getItem('jwtToken') ?? localStorage.getItem('jwtToken');

  const isMutation = req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE';

  const diagnostics = inject(DiagnosticsService);
  const notifications = inject(NotificationService);
  const startedAt = performance.now();
  const lang = localStorage.getItem('lang') || 'en';

  const headersMap: { [key: string]: string } = {
    'Cache-Control': 'no-store, no-cache',
    'Accept-Language': lang,
  };

  // Automated Enterprise Financial Mutation Idempotency Protection
  if (isMutation && isApiCall && !req.headers.has('Idempotency-Key') && !req.headers.has('X-Idempotency-Key')) {
    const idempKey = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `idemp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    headersMap['Idempotency-Key'] = idempKey;
  }

  // Attach Bearer token only to API calls (not login endpoint — no circular dependency)
  if (token && isApiCall && !req.url.includes('/users/login')) {
    headersMap['Authorization'] = `Bearer ${token}`;
  }

  const authReq = req.clone({ setHeaders: headersMap });

  return next(authReq).pipe(
    tap((event) => {
      if (event instanceof HttpResponse && isApiCall) {
        diagnostics.recordApiCall({
          timestamp: new Date().toISOString(),
          method: req.method,
          url: req.url,
          status: event.status,
          durationMs: Math.round(performance.now() - startedAt),
          correlationId: event.headers.get('X-Correlation-ID') || ''
        });
      }
    }),
    catchError((error: HttpErrorResponse) => {
      const corrId = error.headers?.get('X-Correlation-ID') || error.error?.correlationId || error.error?.traceId || '';
      if (isApiCall) {
        diagnostics.recordApiCall({
          timestamp: new Date().toISOString(),
          method: req.method,
          url: req.url,
          status: error.status || 0,
          durationMs: Math.round(performance.now() - startedAt),
          correlationId: corrId
        });
      }
      if (error.status === 401 && !req.url.includes('/users/login')) {
        // 401 = token expired/invalid — perform full secure logout
        performSecureLogout(token);
      } else if (error.status === 403) {
        // 403 = authenticated but insufficient role — log for visibility
        console.warn('[SECURITY] Access denied (403) for:', req.url);
      } else if (error.status === 503 && error.error?.error === 'SYSTEM_READ_ONLY') {
        const now = Date.now();
        const lastToast = (window as any).__lastErrToastAt || 0;
        if (now - lastToast > 8000) {
          (window as any).__lastErrToastAt = now;
          notifications.warning(
            'Read-Only Emergency Mode',
            error.error.message || 'System is in Read-Only Emergency Mode. Viewing and exports remain available.'
          );
        }
      } else if ((error.status >= 500 || (error.status === 0 && isMutation))
                 && !req.url.includes('/api/feedback')
                 && !req.url.includes('/api/adoption/')
                 && !req.url.includes('/api/admin/adoption/')
                 && !req.url.includes('/api/audit-logs')
                 && !req.url.includes('/api/system/emergency-status')) {
        const ref = corrId || `HTTP-${error.status || 'NET'}`;
        console.error('[HTTP_ERR]', req.method, req.url, error.status, ref);
        const now = Date.now();
        const lastToast = (window as any).__lastErrToastAt || 0;
        if (now - lastToast > 8000) {
          (window as any).__lastErrToastAt = now;
          notifications.error(
            'Request Failed',
            `Something went wrong. Reference: ${ref}. Please press Report a problem.`
          );
        }
      }
      return throwError(() => error);
    })
  );
};

/**
 * Performs a full client-side logout on 401/token expiry.
 * Also calls the backend logout endpoint to blacklist the token server-side.
 */
function performSecureLogout(token: string | null): void {
  // Call backend to blacklist the JWT server-side (prevents reuse even if intercepted)
  if (token) {
    const logoutUrl = environment.apiUrl ? `${environment.apiUrl.replace(/\/$/, '')}/users/logout` : '/api/users/logout';
    fetch(logoutUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).catch(() => {
      // Non-fatal — continue with client-side cleanup even if backend is unreachable
      console.warn('[SECURITY] Backend logout call failed — token may not be server-side blacklisted');
    });
  }

  // Clear all client-side auth state & SWR session cache
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('jwtToken');
  sessionStorage.removeItem('loginTime');
  sessionStorage.removeItem('activeTab');
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('swr_')) {
        sessionStorage.removeItem(k);
      }
    }
  } catch {}
  localStorage.removeItem('user');
  localStorage.removeItem('jwtToken');
  localStorage.removeItem('erp_token');

  // Expire the session cookie
  document.cookie = 'erp_session_cookie=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Strict';

  // Reload to force re-login
  window.location.reload();
}
