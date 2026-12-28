import { Injectable } from '@angular/core';

/**
 * Lightweight form draft autosave & restore helper.
 * Persists NON-SENSITIVE form drafts in localStorage (with optional expiry).
 *
 * SECURITY RULE: NEVER pass passwords, tokens, OTPs, Aadhaar numbers,
 * or bank account numbers to this service.
 */
@Injectable({ providedIn: 'root' })
export class FormDraftService {
  private static readonly PREFIX = 'futane_draft_';
  private static readonly DEFAULT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
  private timers = new Map<string, ReturnType<typeof setTimeout>>();

  scheduleSave<T>(formKey: string, data: T, debounceMs = 500): void {
    const existing = this.timers.get(formKey);
    if (existing) {
      clearTimeout(existing);
    }
    const timer = setTimeout(() => {
      this.saveNow(formKey, data);
      this.timers.delete(formKey);
    }, debounceMs);
    this.timers.set(formKey, timer);
  }

  saveNow<T>(formKey: string, data: T): void {
    try {
      const payload = { savedAt: Date.now(), data };
      localStorage.setItem(FormDraftService.PREFIX + formKey, JSON.stringify(payload));
    } catch {
      // Ignore quota / private-mode storage errors safely
    }
  }

  load<T>(formKey: string, maxAgeMs = FormDraftService.DEFAULT_TTL_MS): T | null {
    try {
      const raw = localStorage.getItem(FormDraftService.PREFIX + formKey);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as { savedAt?: number; data?: T };
      if (!parsed || typeof parsed.savedAt !== 'number' || (Date.now() - parsed.savedAt) > maxAgeMs) {
        this.clear(formKey);
        return null;
      }
      return parsed.data ?? null;
    } catch {
      this.clear(formKey);
      return null;
    }
  }

  hasDraft(formKey: string): boolean {
    return this.load(formKey) !== null;
  }

  clear(formKey: string): void {
    const existing = this.timers.get(formKey);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(formKey);
    }
    try {
      localStorage.removeItem(FormDraftService.PREFIX + formKey);
    } catch {
      // Ignore storage errors
    }
  }
}
