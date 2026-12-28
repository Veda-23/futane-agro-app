import { Injectable } from '@angular/core';
import { moveItemInArray } from '@angular/cdk/drag-drop';

export interface DashboardWidgetPref {
  id: string;
  label: string;
  visible: boolean;
}

/**
 * Per-user dashboard widget order & visibility manager using `@angular/cdk/drag-drop`.
 * Zero extra npm packages; persists strictly in localStorage with safe default fallback.
 */
@Injectable({ providedIn: 'root' })
export class DashboardLayoutService {
  private static readonly STORAGE_PREFIX = 'futane_dashboard_layout_';

  load(userKey: string, defaults: DashboardWidgetPref[]): DashboardWidgetPref[] {
    try {
      const raw = localStorage.getItem(DashboardLayoutService.STORAGE_PREFIX + userKey);
      if (!raw) {
        return defaults.map((d) => ({ ...d }));
      }
      const saved: DashboardWidgetPref[] = JSON.parse(raw);
      if (!Array.isArray(saved)) {
        return defaults.map((d) => ({ ...d }));
      }
      const defaultMap = new Map(defaults.map((d) => [d.id, d]));
      const merged: DashboardWidgetPref[] = [];
      for (const item of saved) {
        const def = defaultMap.get(item.id);
        if (def) {
          merged.push({ ...def, visible: item.visible !== false });
          defaultMap.delete(item.id);
        }
      }
      // Append any newly introduced default widgets at the end
      for (const remaining of defaultMap.values()) {
        merged.push({ ...remaining });
      }
      return merged;
    } catch {
      return defaults.map((d) => ({ ...d }));
    }
  }

  save(userKey: string, widgets: DashboardWidgetPref[]): void {
    try {
      localStorage.setItem(
        DashboardLayoutService.STORAGE_PREFIX + userKey,
        JSON.stringify(widgets.map(({ id, label, visible }) => ({ id, label, visible })))
      );
    } catch {
      // Ignore storage quota / private-mode errors safely
    }
  }

  reorder(userKey: string, widgets: DashboardWidgetPref[], previousIndex: number, currentIndex: number): DashboardWidgetPref[] {
    const copy = widgets.map((w) => ({ ...w }));
    moveItemInArray(copy, previousIndex, currentIndex);
    this.save(userKey, copy);
    return copy;
  }

  toggleVisibility(userKey: string, widgets: DashboardWidgetPref[], widgetId: string): DashboardWidgetPref[] {
    const copy = widgets.map((w) => (w.id === widgetId ? { ...w, visible: !w.visible } : { ...w }));
    this.save(userKey, copy);
    return copy;
  }

  reset(userKey: string, defaults: DashboardWidgetPref[]): DashboardWidgetPref[] {
    try {
      localStorage.removeItem(DashboardLayoutService.STORAGE_PREFIX + userKey);
    } catch {
      // Ignore storage errors
    }
    return defaults.map((d) => ({ ...d }));
  }
}
