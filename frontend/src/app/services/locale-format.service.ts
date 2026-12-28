import { Injectable } from '@angular/core';

/**
 * Centralized locale-aware currency, number, and date formatter.
 * Defaults to Indian Rupee (`en-IN` / `INR`), configurable at runtime
 * from company settings without changing any underlying numeric/GST values.
 */
@Injectable({ providedIn: 'root' })
export class LocaleFormatService {
  private locale = 'en-IN';
  private currency = 'INR';

  configure(locale?: string, currency?: string): void {
    if (locale && locale.trim()) {
      this.locale = locale.trim();
    }
    if (currency && currency.trim()) {
      this.currency = currency.trim().toUpperCase();
    }
  }

  formatCurrency(value: number | string | null | undefined, fractionDigits = 2): string {
    const num = Number(value ?? 0);
    if (!Number.isFinite(num)) {
      return new Intl.NumberFormat(this.locale, { style: 'currency', currency: this.currency }).format(0);
    }
    return new Intl.NumberFormat(this.locale, {
      style: 'currency',
      currency: this.currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits
    }).format(num);
  }

  formatNumber(value: number | string | null | undefined, fractionDigits = 0): string {
    const num = Number(value ?? 0);
    if (!Number.isFinite(num)) {
      return '0';
    }
    return new Intl.NumberFormat(this.locale, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits
    }).format(num);
  }

  formatDate(value: Date | string | number | null | undefined, options?: Intl.DateTimeFormatOptions): string {
    if (value === null || value === undefined || value === '') {
      return '—';
    }
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '—';
    }
    return new Intl.DateTimeFormat(this.locale, options ?? {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(date);
  }
}
