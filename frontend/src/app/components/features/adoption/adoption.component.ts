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
    <div class="erp-page-container" style="padding: 20px; max-width: 1400px; margin: 0 auto;">
      <!-- Premium Module Header Card -->
      <div class="card border-0 shadow-sm mb-4" style="border-radius: 16px; border: 1px solid #e2e8f0 !important;">
        <div class="card-body p-3 p-md-4 d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div class="d-flex align-items-center gap-3">
            <div class="d-flex align-items-center justify-content-center text-white shadow-sm"
                 style="width: 48px; height: 48px; border-radius: 12px; background: linear-gradient(135deg, #059669, #047857); flex-shrink: 0;">
              <i class="bi bi-graph-up-arrow fs-5"></i>
            </div>
            <div>
              <span class="badge rounded-pill mb-1" style="background: #ecfdf5; color: #047857; font-size: 10.5px; letter-spacing: 0.04em;">
                PRIVACY-FRIENDLY &bull; ZERO INDIVIDUAL TRACKING
              </span>
              <h4 class="mb-0 fw-bold" style="color: #0f172a; font-size: 1.25rem;">Adoption Analytics</h4>
              <small class="text-muted">Role-level usage, friction points, slowest screens, and pilot volume vs old system</small>
            </div>
          </div>
          <div class="d-flex gap-2 align-items-center flex-wrap">
            <button type="button" class="btn btn-sm fw-semibold" style="height: 36px; border-radius: 10px;"
                    [ngClass]="summary?.enabled ? 'btn-outline-warning' : 'btn-outline-success'"
                    (click)="toggleTracking()">
              <i class="bi me-1" [ngClass]="summary?.enabled ? 'bi-pause-circle' : 'bi-play-circle'"></i>
              {{ summary?.enabled ? 'Switch Analytics Off' : 'Switch Analytics On' }}
            </button>
            <button type="button" class="btn btn-outline-secondary btn-sm fw-semibold" style="height: 36px; border-radius: 10px;" (click)="exportWeeklyCsv()">
              <i class="bi bi-download me-1"></i> Weekly Export (CSV)
            </button>
            <button type="button" class="btn btn-success btn-sm fw-semibold" style="height: 36px; border-radius: 10px; background: #059669; border-color: #059669;" (click)="load()">
              <i class="bi bi-arrow-clockwise me-1"></i> Refresh
            </button>
          </div>
        </div>
      </div>

      <!-- Empty / Disabled State Card -->
      <div *ngIf="!summary || !summary.enabled" class="card border-0 shadow-sm mb-4" style="border-radius: 14px; border: 1px solid #fde68a !important; background: #fffbeb;">
        <div class="card-body p-4 d-flex align-items-center justify-content-between flex-wrap gap-3">
          <div class="d-flex align-items-center gap-3">
            <i class="bi bi-shield-check fs-3 text-warning"></i>
            <div>
              <h6 class="fw-bold mb-1" style="color: #78350f;">Adoption Telemetry is Currently {{ summary ? 'Paused' : 'Loading...' }}</h6>
              <p class="mb-0 small" style="color: #92400e;">Click <strong>Switch Analytics On</strong> above to collect anonymous role-level screen timings and pilot adoption counts.</p>
            </div>
          </div>
          <button *ngIf="summary && !summary.enabled" type="button" class="btn btn-success btn-sm fw-semibold" style="height: 36px; border-radius: 10px; background: #059669;" (click)="toggleTracking()">
            <i class="bi bi-play-circle me-1"></i> Enable Now
          </button>
        </div>
      </div>

      <div class="row g-3 mb-4" *ngIf="summary">
        <div class="col-md-4">
          <div class="card border-0 shadow-sm p-3 h-100" style="border-radius: 14px; border: 1px solid #e2e8f0 !important;">
            <h6 class="fw-bold mb-3 d-flex align-items-center gap-2"><i class="bi bi-people text-success"></i> Active Usage by Role (7 Days)</h6>
            <div *ngFor="let r of objectEntries(summary.eventsByRoleWeek)" class="d-flex justify-content-between py-2 border-bottom">
              <span class="fw-medium">{{ r[0] }}</span>
              <strong>{{ r[1] }} events <small class="text-muted">(today: {{ summary.eventsByRoleToday?.[r[0]] || 0 }})</small></strong>
            </div>
            <div *ngIf="!objectEntries(summary.eventsByRoleWeek).length" class="text-muted small py-3 text-center">No events recorded yet.</div>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card border-0 shadow-sm p-3 h-100" style="border-radius: 14px; border: 1px solid #e2e8f0 !important;">
            <h6 class="fw-bold mb-3 d-flex align-items-center gap-2"><i class="bi bi-stopwatch text-primary"></i> Tasks Completed &amp; Slowest Screens</h6>
            <div class="small mb-3">
              <div class="text-muted fw-semibold mb-1">Completed Tasks</div>
              <span *ngFor="let t of summary.tasksCompletedByScreen; let last = last" class="badge bg-light text-dark border me-1 mb-1">{{ t.screen }} ({{ t.count }})</span>
              <span *ngIf="!summary.tasksCompletedByScreen?.length" class="text-muted">None</span>
            </div>
            <div class="small">
              <div class="text-muted fw-semibold mb-1">Slowest Screens (avg ms)</div>
              <div *ngFor="let s of summary.slowestScreens" class="d-flex justify-content-between py-1 border-bottom">
                <span>{{ s.screen }}</span><strong>{{ s.avgDurationMs }} ms</strong>
              </div>
              <div *ngIf="!summary.slowestScreens?.length" class="text-muted">No timing samples yet.</div>
            </div>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card border-0 shadow-sm p-3 h-100" style="border-radius: 14px; border: 1px solid #e2e8f0 !important;">
            <h6 class="fw-bold mb-3 d-flex align-items-center gap-2"><i class="bi bi-exclamation-triangle text-warning"></i> Validation Failures &amp; Errors</h6>
            <div class="small mb-3">
              <div class="text-muted fw-semibold mb-1">Validation Failures by Field</div>
              <div *ngFor="let v of summary.validationFailuresByField" class="d-flex justify-content-between py-1 border-bottom">
                <span>{{ v.field }}</span><strong>{{ v.count }}</strong>
              </div>
              <div *ngIf="!summary.validationFailuresByField?.length" class="text-muted">None</div>
            </div>
            <div class="small">
              <div class="text-muted fw-semibold mb-1">Errors per Screen</div>
              <div *ngFor="let e of summary.errorsByScreen" class="d-flex justify-content-between py-1 border-bottom">
                <span>{{ e.screen }}</span><strong>{{ e.count }}</strong>
              </div>
              <div *ngIf="!summary.errorsByScreen?.length" class="text-muted">None</div>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3" *ngIf="summary">
        <div class="col-md-7">
          <div class="card border-0 shadow-sm p-3 h-100" style="border-radius: 14px; border: 1px solid #e2e8f0 !important;">
            <h6 class="fw-bold mb-3">Today's Module Counts vs Old System Baseline (Pilot)</h6>
            <table class="table table-sm table-hover align-middle mb-0">
              <thead class="table-light">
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
                  <td class="fw-semibold">{{ (+m[1]) - (oldBaselines[m[0]] || 0) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="col-md-5">
          <div class="card border-0 shadow-sm p-3 h-100" style="border-radius: 14px; border: 1px solid #e2e8f0 !important;">
            <h6 class="fw-bold mb-2">Features Never Used ({{ summary.windowDays }}d)</h6>
            <p class="small text-muted mb-3">Candidates to simplify, hide via feature flags, or train staff on:</p>
            <div class="d-flex flex-wrap gap-2">
              <span *ngFor="let u of summary.unusedFeatures" class="badge rounded-pill bg-light text-dark border px-3 py-2">{{ u }}</span>
              <span *ngIf="!summary.unusedFeatures?.length" class="text-success small fw-semibold">All modules actively used!</span>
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
