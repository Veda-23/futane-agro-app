import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdoptionAnalyticsService } from '../../../services/adoption-analytics.service';
import { NotificationService } from '../../../services/notification.service';

@Component({
  selector: 'app-adoption',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="erp-page-container">
      <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h4 class="mb-0 fw-bold"><i class="bi bi-graph-up-arrow me-2 text-success"></i>Adoption Analytics (Privacy-Friendly)</h4>
          <small class="text-muted">Role-level usage, friction points, slowest screens, and pilot volume vs old system — zero individual tracking</small>
        </div>
        <div class="d-flex gap-2 align-items-center flex-wrap">
          <button type="button" class="btn btn-sm"
                  [ngClass]="summary?.enabled ? 'btn-outline-warning' : 'btn-outline-success'"
                  (click)="toggleTracking()">
            <i class="bi" [ngClass]="summary?.enabled ? 'bi-pause-circle' : 'bi-play-circle'"></i>
            {{ summary?.enabled ? 'Switch Analytics Off' : 'Switch Analytics On' }}
          </button>
          <button type="button" class="btn btn-outline-secondary btn-sm" (click)="exportWeeklyCsv()">
            <i class="bi bi-download me-1"></i> Weekly Export (CSV)
          </button>
          <button type="button" class="btn btn-primary btn-sm" (click)="load()">
            <i class="bi bi-arrow-clockwise me-1"></i> Refresh
          </button>
        </div>
      </div>

      <div class="row g-3 mb-3" *ngIf="summary">
        <div class="col-md-4">
          <div class="card p-3 h-100">
            <h6 class="fw-bold mb-2">Active Usage by Role (7 Days)</h6>
            <div *ngFor="let r of objectEntries(summary.eventsByRoleWeek)" class="d-flex justify-content-between py-1 border-bottom">
              <span>{{ r[0] }}</span>
              <strong>{{ r[1] }} events (today: {{ summary.eventsByRoleToday?.[r[0]] || 0 }})</strong>
            </div>
            <div *ngIf="!objectEntries(summary.eventsByRoleWeek).length" class="text-muted small">No events recorded yet.</div>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card p-3 h-100">
            <h6 class="fw-bold mb-2">Tasks Completed &amp; Slowest Screens</h6>
            <div class="small mb-2">
              <strong>Completed Tasks:</strong>
              <span *ngFor="let t of summary.tasksCompletedByScreen; let last = last">{{ t.screen }} ({{ t.count }})<span *ngIf="!last">, </span></span>
              <span *ngIf="!summary.tasksCompletedByScreen?.length">None</span>
            </div>
            <div class="small">
              <strong>Slowest Screens (avg ms):</strong>
              <div *ngFor="let s of summary.slowestScreens">{{ s.screen }}: <strong>{{ s.avgDurationMs }} ms</strong></div>
              <div *ngIf="!summary.slowestScreens?.length" class="text-muted">No timing samples yet.</div>
            </div>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card p-3 h-100">
            <h6 class="fw-bold mb-2">Validation Failures &amp; Errors</h6>
            <div class="small mb-2">
              <strong>Validation Failures by Field:</strong>
              <div *ngFor="let v of summary.validationFailuresByField">{{ v.field }}: {{ v.count }}</div>
              <div *ngIf="!summary.validationFailuresByField?.length" class="text-muted">None</div>
            </div>
            <div class="small">
              <strong>Errors per Screen:</strong>
              <div *ngFor="let e of summary.errorsByScreen">{{ e.screen }}: {{ e.count }}</div>
              <div *ngIf="!summary.errorsByScreen?.length" class="text-muted">None</div>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3" *ngIf="summary">
        <div class="col-md-7">
          <div class="card p-3 h-100">
            <h6 class="fw-bold mb-2">Today's Module Counts vs Old System Baseline (Pilot)</h6>
            <table class="table table-sm mb-0">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>New ERP (Today)</th>
                  <th>Old System Daily Baseline</th>
                  <th>Delta</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let m of objectEntries(summary.dailyModuleCounts)">
                  <td class="text-capitalize fw-semibold">{{ m[0] }}</td>
                  <td>{{ m[1] }}</td>
                  <td style="max-width: 110px;">
                    <input type="number" class="form-control form-control-sm" [(ngModel)]="oldBaselines[m[0]]">
                  </td>
                  <td>{{ (+m[1]) - (oldBaselines[m[0]] || 0) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="col-md-5">
          <div class="card p-3 h-100">
            <h6 class="fw-bold mb-2">Features Never Used ({{ summary.windowDays }}d)</h6>
            <p class="small text-muted mb-2">Candidates to simplify, hide via feature flags, or train staff on:</p>
            <div class="d-flex flex-wrap gap-1">
              <span *ngFor="let u of summary.unusedFeatures" class="badge bg-secondary">{{ u }}</span>
              <span *ngIf="!summary.unusedFeatures?.length" class="text-success small">All modules actively used!</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AdoptionComponent implements OnInit {
  summary: any = null;
  oldBaselines: Record<string, number> = {
    sales: 0,
    invoices: 0,
    production: 0,
    payments: 0,
    expenses: 0,
    dispatches: 0
  };

  constructor(private adoption: AdoptionAnalyticsService, private notifications: NotificationService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.adoption.getSummary(7).subscribe({
      next: (res) => { this.summary = res; }
    });
  }

  toggleTracking(): void {
    const next = !this.summary?.enabled;
    this.adoption.toggleEnabled(next).subscribe({
      next: (res) => {
        if (this.summary) this.summary.enabled = res.enabled;
        this.adoption.setEnabledLocally(res.enabled);
        this.notifications.info('Adoption Analytics', res.enabled ? 'Analytics enabled.' : 'Analytics switched off.');
      }
    });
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
  }

  objectEntries(obj: Record<string, any> | null | undefined): [string, any][] {
    return obj ? Object.entries(obj) : [];
  }
}
