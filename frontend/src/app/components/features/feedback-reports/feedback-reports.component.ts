import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DiagnosticsService } from '../../../services/diagnostics.service';
import { NotificationService } from '../../../services/notification.service';

@Component({
  selector: 'app-feedback-reports',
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
              <i class="bi bi-bug-fill fs-5"></i>
            </div>
            <div>
              <span class="badge rounded-pill mb-1" style="background: #ecfdf5; color: #047857; font-size: 10.5px; letter-spacing: 0.04em;">
                TELEMETRY &amp; AUDIT TRIAGE
              </span>
              <h4 class="mb-0 fw-bold" style="color: #0f172a; font-size: 1.25rem;">Problem Reports &amp; Triage</h4>
              <small class="text-muted">User-submitted bug reports with scrubbed API/console telemetry, audit correlation, and status workflow</small>
            </div>
          </div>
          <div class="d-flex gap-2 align-items-center">
            <button type="button" class="btn btn-outline-secondary btn-sm fw-semibold" style="height: 36px; border-radius: 10px;" (click)="loadWeekly()">
              <i class="bi bi-bar-chart-line me-1"></i> {{ showWeekly ? 'Hide Weekly Digest' : 'Weekly Triage Summary' }}
            </button>
            <button type="button" class="btn btn-success btn-sm fw-semibold" style="height: 36px; border-radius: 10px; background: #059669; border-color: #059669;" (click)="loadReports()">
              <i class="bi bi-arrow-clockwise me-1"></i> Refresh
            </button>
          </div>
        </div>
      </div>

      <!-- Weekly Triage Digest -->
      <div class="card mb-3 p-3" *ngIf="showWeekly && weekly">
        <h6 class="fw-bold mb-2"><i class="bi bi-calendar-week me-1"></i> Last {{ weekly.windowDays }} Days Summary</h6>
        <div class="d-flex gap-4 flex-wrap mb-2">
          <div><strong>Opened:</strong> {{ weekly.openedCount }}</div>
          <div><strong>Closed:</strong> {{ weekly.closedCount }}</div>
          <div>
            <strong>Median Fix Hours:</strong>
            S1: {{ weekly.medianHoursToFixBySeverity?.S1 ?? '-' }}h |
            S2: {{ weekly.medianHoursToFixBySeverity?.S2 ?? '-' }}h |
            S3: {{ weekly.medianHoursToFixBySeverity?.S3 ?? '-' }}h |
            S4: {{ weekly.medianHoursToFixBySeverity?.S4 ?? '-' }}h
          </div>
        </div>
        <div class="d-flex gap-4 flex-wrap" style="font-size: 13px;">
          <div>
            <strong>Top Screens:</strong>
            <span *ngFor="let s of weekly.top5Screens; let last = last">{{ s.screen }} ({{ s.count }})<span *ngIf="!last">, </span></span>
            <span *ngIf="!weekly.top5Screens?.length">None</span>
          </div>
          <div>
            <strong>Repeat Issues:</strong>
            <span *ngFor="let r of weekly.repeatReports; let last = last">{{ r.signature }} ({{ r.count }}x)<span *ngIf="!last">; </span></span>
            <span *ngIf="!weekly.repeatReports?.length">None</span>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="card border-0 shadow-sm p-3 mb-4" style="border-radius: 14px; border: 1px solid #e2e8f0 !important;">
        <div class="row g-3 align-items-end">
          <div class="col-md-3">
            <label class="form-label mb-1 fw-semibold text-secondary" style="font-size: 12px;">Status</label>
            <select class="form-select form-select-sm" style="height: 36px; border-radius: 8px;" [(ngModel)]="filterStatus" (change)="loadReports()">
              <option value="">All Statuses</option>
              <option value="NEW">NEW</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="FIXED">FIXED</option>
              <option value="WONT_FIX">WONT_FIX</option>
            </select>
          </div>
          <div class="col-md-2">
            <label class="form-label mb-1 fw-semibold text-secondary" style="font-size: 12px;">Severity</label>
            <select class="form-select form-select-sm" style="height: 36px; border-radius: 8px;" [(ngModel)]="filterSeverity" (change)="loadReports()">
              <option value="">All</option>
              <option value="S1">S1 (Critical)</option>
              <option value="S2">S2 (High)</option>
              <option value="S3">S3 (Medium)</option>
              <option value="S4">S4 (Suggestion)</option>
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label mb-1 fw-semibold text-secondary" style="font-size: 12px;">Module / Screen</label>
            <input type="text" class="form-control form-control-sm" style="height: 36px; border-radius: 8px;" [(ngModel)]="filterModule" (keyup.enter)="loadReports()" placeholder="e.g. sales, invoices">
          </div>
          <div class="col-md-3">
            <label class="form-label mb-1 fw-semibold text-secondary" style="font-size: 12px;">Reporter Username</label>
            <input type="text" class="form-control form-control-sm" style="height: 36px; border-radius: 8px;" [(ngModel)]="filterUser" (keyup.enter)="loadReports()" placeholder="Filter by user">
          </div>
          <div class="col-md-1">
            <button type="button" class="btn btn-success btn-sm w-100 fw-semibold" style="height: 36px; border-radius: 8px; background: #059669; border-color: #059669;" (click)="loadReports()">Go</button>
          </div>
        </div>
      </div>

      <!-- Reports Table -->
      <div class="card border-0 shadow-sm overflow-hidden" style="border-radius: 14px; border: 1px solid #e2e8f0 !important;">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Screen</th>
                <th>Summary</th>
                <th>Reporter</th>
                <th>Correlation ID</th>
                <th style="text-align: center;">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of reports">
                <td class="font-mono fw-semibold">{{ r.referenceNo }}</td>
                <td>
                  <span class="badge" [ngClass]="r.severity === 'S1' ? 'bg-danger' : (r.severity === 'S2' ? 'bg-warning text-dark' : 'bg-secondary')">
                    {{ r.severity }}
                  </span>
                </td>
                <td><span class="badge bg-info text-dark">{{ r.status }}</span></td>
                <td>{{ r.screenName || '-' }}</td>
                <td style="max-width: 280px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">{{ r.whatHappened }}</td>
                <td>{{ r.username }} <small class="text-muted">({{ r.userRole }})</small></td>
                <td class="font-mono" style="font-size: 12px;">{{ r.correlationId || '-' }}</td>
                <td style="text-align: center;">
                  <div class="row-actions-group">
                    <button type="button" class="btn-view" title="Inspect & Triage" (click)="inspect(r)">
                      <i class="bi bi-eye"></i>
                    </button>
                  </div>
                </td>
              </tr>
              <tr *ngIf="!reports.length && !loading">
                <td colspan="8" class="text-center text-muted py-4">No problem reports found for the selected filters.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Detail & Triage Modal -->
      <div class="erp-modal-backdrop" *ngIf="selected" (click)="selected = null">
        <div class="erp-modal" style="max-width: 820px;" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div style="display: flex; align-items: center; gap: 12px;">
              <div class="modal-icon-badge"><i class="bi bi-clipboard2-pulse"></i></div>
              <div>
                <h5 class="modal-title" style="margin: 0;">{{ selected.referenceNo }} ({{ selected.severity }})</h5>
                <small style="opacity: 0.8;">{{ selected.screenName }} • v{{ selected.appVersion }} • {{ selected.clientTimeTz }}</small>
              </div>
            </div>
            <button type="button" class="modal-close-btn" (click)="selected = null" aria-label="Close">×</button>
          </div>
          <div class="modal-body" style="max-height: 70vh; overflow-y: auto;">
            <div class="row g-3 mb-3">
              <div class="col-md-4">
                <label class="form-label fw-semibold">Status</label>
                <select class="form-select form-select-sm" [(ngModel)]="editStatus">
                  <option value="NEW">NEW</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="FIXED">FIXED</option>
                  <option value="WONT_FIX">WONT_FIX</option>
                </select>
              </div>
              <div class="col-md-4">
                <label class="form-label fw-semibold">Fixed in Version</label>
                <input type="text" class="form-control form-control-sm" [(ngModel)]="editFixedVersion" placeholder="e.g. 6.1.1">
              </div>
              <div class="col-md-4">
                <label class="form-label fw-semibold">Assigned To</label>
                <input type="text" class="form-control form-control-sm" [(ngModel)]="editAssignedTo" placeholder="Owner name">
              </div>
              <div class="col-12">
                <label class="form-label fw-semibold">Triage Notes</label>
                <textarea class="form-control form-control-sm" rows="2" [(ngModel)]="editNotes"></textarea>
              </div>
            </div>

            <div class="mb-2"><strong>Doing:</strong> {{ selected.whatDoing }}</div>
            <div class="mb-2"><strong>Happened:</strong> {{ selected.whatHappened }}</div>
            <div class="mb-2"><strong>Expected:</strong> {{ selected.whatExpected || '-' }}</div>
            <div class="mb-2"><strong>Browser / Viewport / Lang:</strong> {{ selected.screenSize }} • {{ selected.language }} • {{ selected.browserInfo }}</div>
            <div class="mb-3" *ngIf="selected.githubIssueUrl">
              <strong>GitHub Issue:</strong> <a [href]="selected.githubIssueUrl" target="_blank" rel="noopener">{{ selected.githubIssueUrl }}</a>
            </div>

            <div class="mb-3" *ngIf="auditContext">
              <h6 class="fw-bold mb-1">Correlated Audit Logs &amp; Sentry Query</h6>
              <div class="mb-1"><small>Sentry Query: <code class="font-mono">{{ auditContext.sentryQuery }}</code></small></div>
              <div class="small text-muted" *ngIf="!auditContext.auditLogs?.length">No matching audit log rows found.</div>
              <ul class="small mb-0" *ngIf="auditContext.auditLogs?.length">
                <li *ngFor="let a of auditContext.auditLogs">
                  <code>{{ a.timestamp }}</code> — <strong>{{ a.action }}</strong> ({{ a.tableName || '-' }}) by {{ a.username }}
                </li>
              </ul>
            </div>

            <div class="mb-3" *ngIf="selected.screenshotDataUrl">
              <h6 class="fw-bold mb-1">Attached Screenshot</h6>
              <img [src]="selected.screenshotDataUrl" alt="User screenshot" style="max-width: 100%; border-radius: 8px;">
            </div>

            <details class="mb-2">
              <summary class="fw-semibold" style="cursor: pointer;">Last 20 API Calls (Scrubbed)</summary>
              <pre class="p-2 mt-1" style="font-size: 11px; max-height: 160px; overflow: auto;">{{ selected.apiCallsJson || '[]' }}</pre>
            </details>
            <details>
              <summary class="fw-semibold" style="cursor: pointer;">Last 20 Console Errors (Scrubbed)</summary>
              <pre class="p-2 mt-1" style="font-size: 11px; max-height: 160px; overflow: auto;">{{ selected.consoleErrorsJson || '[]' }}</pre>
            </details>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="selected = null">Close</button>
            <button type="button" class="btn btn-primary" (click)="saveTriage()">Save Triage</button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class FeedbackReportsComponent implements OnInit {
  reports: any[] = [];
  loading = false;
  filterStatus = '';
  filterSeverity = '';
  filterModule = '';
  filterUser = '';

  selected: any = null;
  auditContext: any = null;
  editStatus = 'NEW';
  editFixedVersion = '';
  editAssignedTo = '';
  editNotes = '';

  showWeekly = false;
  weekly: any = null;

  constructor(private diagnostics: DiagnosticsService, private notifications: NotificationService) {}

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
    this.loading = true;
    this.diagnostics.listReports({
      status: this.filterStatus,
      severity: this.filterSeverity,
      module: this.filterModule,
      user: this.filterUser
    }).subscribe({
      next: (rows) => { this.reports = rows || []; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  loadWeekly(): void {
    this.showWeekly = !this.showWeekly;
    if (this.showWeekly && !this.weekly) {
      this.diagnostics.getWeeklyReport(7).subscribe({
        next: (w) => { this.weekly = w; }
      });
    }
  }

  inspect(row: any): void {
    this.selected = row;
    this.editStatus = row.status || 'NEW';
    this.editFixedVersion = row.fixedInVersion || '';
    this.editAssignedTo = row.assignedTo || '';
    this.editNotes = row.triageNotes || '';
    this.auditContext = null;
    this.diagnostics.getAuditContext(row.id).subscribe({
      next: (ctx) => { this.auditContext = ctx; }
    });
  }

  saveTriage(): void {
    if (!this.selected) return;
    this.diagnostics.updateReport(this.selected.id, {
      status: this.editStatus,
      fixedInVersion: this.editFixedVersion,
      assignedTo: this.editAssignedTo,
      triageNotes: this.editNotes
    }).subscribe({
      next: (updated) => {
        Object.assign(this.selected, updated);
        this.notifications.success('Triage Updated', `${updated.referenceNo} -> ${updated.status}`);
        this.loadReports();
      }
    });
  }
}
