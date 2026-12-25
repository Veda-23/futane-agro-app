import { Observable, catchError, tap, throwError } from 'rxjs';
import { NotificationService } from './notification.service';

export interface OptimisticUpdateOptions<T> {
  /** Apply the local UI change immediately before the HTTP call finishes. */
  apply: () => void;
  /** Roll back the local UI change cleanly if the API request fails. */
  rollback: () => void;
  /** The backend request observable (must NOT be a financial/GST/invoice/stock mutation). */
  request$: Observable<T>;
  /** Optional success callback (e.g. reconcile server-returned entity). */
  onSuccess?: (result: T) => void;
  /** Optional toast service to display a clear rollback error message. */
  notifications?: NotificationService;
  /** Error toast message shown if rollback executes. */
  errorTitle?: string;
  errorMessage?: string;
}

/**
 * Reusable helper for SAFE, REVERSIBLE optimistic UI updates (e.g. feature toggles,
 * bookmarking, simple status flags, non-financial preference edits).
 *
 * ZERO-TOLERANCE GUARDRAIL:
 * NEVER use optimistic UI for GST calculations, invoices, payments, ledger postings,
 * salary payouts, or inventory/stock deductions.
 */
export function runOptimisticUpdate<T>(options: OptimisticUpdateOptions<T>): Observable<T> {
  options.apply();

  return options.request$.pipe(
    tap((result) => {
      if (options.onSuccess) {
        options.onSuccess(result);
      }
    }),
    catchError((err) => {
      options.rollback();
      if (options.notifications) {
        options.notifications.error(
          options.errorTitle || 'Update Failed',
          options.errorMessage || 'Your change could not be saved and has been reverted.'
        );
      }
      return throwError(() => err);
    })
  );
}
