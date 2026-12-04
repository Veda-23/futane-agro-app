import { ErrorHandler, Injectable, Injector } from '@angular/core';
import { DiagnosticsService } from './diagnostics.service';
import { NotificationService } from './notification.service';

/**
 * Global Angular ErrorHandler capturing uncaught UI exceptions without exposing raw stack traces.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private injector: Injector) {}

  handleError(error: unknown): void {
    const msg = error instanceof Error ? error.message : String(error || 'Unexpected UI error');
    try {
      const diagnostics = this.injector.get(DiagnosticsService);
      diagnostics.recordConsoleError('AngularErrorHandler', msg);

      const corrId = diagnostics.getLatestCorrelationId() || `UI-${Date.now().toString(36).toUpperCase()}`;
      const notify = this.injector.get(NotificationService, null);
      if (notify && !msg.includes('ExpressionChangedAfterItHasBeenCheckedError')) {
        notify.error(
          'Unexpected Error',
          `Something went wrong. Reference: ${corrId}. Please press Report a problem.`
        );
      }
    } catch {
      // Fallback: avoid infinite error loop
    }
    // Still log to browser console for local debugging
    console.error('[GlobalErrorHandler]', error);
  }
}
