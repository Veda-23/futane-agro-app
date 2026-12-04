import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ApiTelemetryEntry {
  timestamp: string;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  correlationId: string;
}

export interface ConsoleErrorEntry {
  timestamp: string;
  source: string;
  message: string;
}

const MAX_BUFFER = 20;

/**
 * Strips tokens, passwords, Aadhaar numbers, bank account numbers, and card numbers.
 */
export function scrubPii(input: string): string {
  if (!input) return '';
  let out = String(input);
  out = out.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]');
  out = out.replace(/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, '[JWT_REDACTED]');
  out = out.replace(/("?(?:password|passwd|pwd|secret|token|jwtToken|apiKey|authorization|razorpay_signature)"?\s*[:=]\s*"?)([^"\s,&}]+)/gi, '$1[REDACTED]');
  out = out.replace(/\b(?:\d{4}[\s-]?){3}(\d{4})\b/g, 'XXXX-XXXX-XXXX-$1');
  out = out.replace(/\b(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})\b/g, 'XXXX XXXX $3');
  out = out.replace(/(account(?:No|Number|_no)?|acct(?:No)?|bankAccount)\s*[:=]\s*"?\d{6,14}(\d{4})"?/gi, '$1=XXXXXX$2');
  return out;
}

/**
 * Sentry beforeSend hook for scrubbing PII before any error event leaves the browser.
 */
export function sentryBeforeSend(event: any): any {
  if (!event) return event;
  try {
    if (event.message) event.message = scrubPii(event.message);
    if (event.request?.url) event.request.url = sanitizeUrl(event.request.url);
    if (event.request?.headers) {
      delete event.request.headers['Authorization'];
      delete event.request.headers['authorization'];
      delete event.request.headers['Cookie'];
    }
    if (event.request?.data && typeof event.request.data === 'string') {
      event.request.data = scrubPii(event.request.data);
    }
    if (event.user) {
      event.user = { id: event.user.id, role: event.user.role };
    }
  } catch {
    // never block error reporting on scrub error
  }
  return event;
}

export function sanitizeUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  try {
    const u = new URL(rawUrl, window.location.origin);
    const sensitiveParams = ['token', 'jwt', 'password', 'secret', 'key', 'auth', 'code', 'signature'];
    sensitiveParams.forEach((p) => {
      if (u.searchParams.has(p)) u.searchParams.set(p, '[REDACTED]');
    });
    return u.pathname + (u.search ? u.search : '');
  } catch {
    return scrubPii(rawUrl.split('?')[0]);
  }
}

@Injectable({ providedIn: 'root' })
export class DiagnosticsService {
  private apiCalls: ApiTelemetryEntry[] = [];
  private consoleErrors: ConsoleErrorEntry[] = [];
  private initialized = false;

  constructor(private http: HttpClient) {
    this.installGlobalListeners();
  }

  private installGlobalListeners(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    const origError = console.error;
    console.error = (...args: unknown[]) => {
      try {
        const msg = args.map((a) => (typeof a === 'string' ? a : (a as any)?.message || JSON.stringify(a))).join(' ');
        this.recordConsoleError('console.error', msg);
      } catch {}
      origError.apply(console, args as any);
    };

    window.addEventListener('error', (ev) => {
      this.recordConsoleError('window.error', ev.message || 'Uncaught window error');
    });

    window.addEventListener('unhandledrejection', (ev) => {
      const reason = (ev.reason && (ev.reason.message || String(ev.reason))) || 'Unhandled promise rejection';
      this.recordConsoleError('unhandledrejection', reason);
    });
  }

  recordApiCall(entry: ApiTelemetryEntry): void {
    this.apiCalls.push({
      ...entry,
      url: sanitizeUrl(entry.url)
    });
    if (this.apiCalls.length > MAX_BUFFER) {
      this.apiCalls.shift();
    }
  }

  recordConsoleError(source: string, message: string): void {
    const clean = scrubPii(message).slice(0, 500);
    if (!clean) return;
    this.consoleErrors.push({
      timestamp: new Date().toISOString(),
      source,
      message: clean
    });
    if (this.consoleErrors.length > MAX_BUFFER) {
      this.consoleErrors.shift();
    }
  }

  getLastApiCalls(): ApiTelemetryEntry[] {
    return [...this.apiCalls];
  }

  getLastConsoleErrors(): ConsoleErrorEntry[] {
    return [...this.consoleErrors];
  }

  getLatestCorrelationId(): string {
    for (let i = this.apiCalls.length - 1; i >= 0; i--) {
      if (this.apiCalls[i].correlationId) return this.apiCalls[i].correlationId;
    }
    return '';
  }

  async captureScreenshot(): Promise<string | null> {
    try {
      const mod: any = await import('html2canvas');
      const html2canvas = mod.default || mod;
      const canvas: HTMLCanvasElement = await html2canvas(document.body, {
        scale: 0.65,
        logging: false,
        useCORS: true
      });
      return canvas.toDataURL('image/jpeg', 0.65);
    } catch {
      return null;
    }
  }

  submitReport(payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/feedback`, payload);
  }

  listReports(filters: { status?: string; severity?: string; module?: string; user?: string }): Observable<any[]> {
    const params: any = {};
    if (filters.status) params.status = filters.status;
    if (filters.severity) params.severity = filters.severity;
    if (filters.module) params.module = filters.module;
    if (filters.user) params.user = filters.user;
    return this.http.get<any[]>(`${environment.apiUrl}/feedback`, { params });
  }

  updateReport(id: number, body: any): Observable<any> {
    return this.http.patch<any>(`${environment.apiUrl}/feedback/${id}`, body);
  }

  getAuditContext(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/feedback/${id}/audit-context`);
  }

  getWeeklyReport(days = 7): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/feedback/weekly-report`, { params: { days } });
  }
}
