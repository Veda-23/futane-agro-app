import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdoptionAnalyticsService } from '../../../services/adoption-analytics.service';
import { NotificationService } from '../../../services/notification.service';

@Component({
  selector: 'app-adoption',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './adoption.component.html',
  styleUrls: ['./adoption.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdoptionComponent implements OnInit {
  summary: any = null;
  roleWeekEntries: [string, any][] = [];
  dailyModuleEntries: [string, any][] = [];
  loading = false;
  toggling = false;
  errorMsg = '';

  oldBaselines: Record<string, number> = {
    sales: 0,
    invoices: 0,
    production: 0,
    payments: 0,
    expenses: 0,
    dispatches: 0
  };

  constructor(
    private adoption: AdoptionAnalyticsService,
    private notifications: NotificationService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMsg = '';
    this.adoption.getSummary(7).subscribe({
      next: (res) => {
        this.summary = res;
        this.roleWeekEntries = res?.eventsByRoleWeek ? Object.entries(res.eventsByRoleWeek) : [];
        this.dailyModuleEntries = res?.dailyModuleCounts ? Object.entries(res.dailyModuleCounts) : [];
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.message || 'Unable to load Adoption Analytics. Please verify Super Admin session and backend connection.';
        this.cdr.markForCheck();
      }
    });
  }

  toggleTracking(): void {
    if (this.toggling) return;
    const next = !this.summary?.enabled;
    this.toggling = true;
    this.adoption.toggleEnabled(next).subscribe({
      next: (res) => {
        this.toggling = false;
        if (this.summary) this.summary.enabled = res.enabled;
        this.adoption.setEnabledLocally(res.enabled);
        this.notifications.info('Adoption Analytics', res.enabled ? 'Analytics enabled.' : 'Analytics switched off.');
      },
      error: () => {
        this.toggling = false;
        this.notifications.error('Update Failed', 'Could not update analytics tracking state.');
      }
    });
  }

  get totalEventsWeek(): number {
    return this.objectEntries(this.summary?.eventsByRoleWeek).reduce((acc, [, v]) => acc + (Number(v) || 0), 0);
  }

  get totalTasksCompleted(): number {
    return (this.summary?.tasksCompletedByScreen || []).reduce((acc: number, t: any) => acc + (Number(t.count) || 0), 0);
  }

  get avgScreenLatencyMs(): number | null {
    const list = this.summary?.slowestScreens || [];
    if (!list.length) return null;
    const sum = list.reduce((acc: number, s: any) => acc + (Number(s.avgDurationMs) || 0), 0);
    return Math.round(sum / list.length);
  }

  exportWeeklyCsv(): void {
    if (!this.summary) return;
    const lines = ['Section,Key,Value'];
    for (const [k, v] of this.objectEntries(this.summary.eventsByRoleWeek)) lines.push(`RoleEvents7d,${k},${v}`);
    for (const t of (this.summary.tasksCompletedByScreen || [])) lines.push(`TasksCompleted,${t.screen},${t.count}`);
    for (const s of (this.summary.slowestScreens || [])) lines.push(`SlowestScreenMs,${s.screen},${s.avgDurationMs}`);
    for (const [k, v] of this.objectEntries(this.summary.dailyModuleCounts)) lines.push(`DailyModuleCount,${k},${v}`);
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `futane-adoption-weekly-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  objectEntries(obj: Record<string, any> | null | undefined): [string, any][] {
    return obj ? Object.entries(obj) : [];
  }

  trackByKey(index: number, item: [string, any]): string {
    return item?.[0] ?? String(index);
  }
}
