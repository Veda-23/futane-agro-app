import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DiagnosticsService } from '../../../services/diagnostics.service';
import { NotificationService } from '../../../services/notification.service';

@Component({
  selector: 'app-feedback-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './feedback-reports.component.html',
  styleUrls: ['./feedback-reports.component.css']
})
export class FeedbackReportsComponent implements OnInit {
  reports: any[] = [];
  loading = false;
  saving = false;
  errorMsg = '';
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

  get openReportsCount(): number {
    return this.reports.filter(r => r.status !== 'FIXED' && r.status !== 'WONT_FIX').length;
  }

  get criticalReportsCount(): number {
    return this.reports.filter(r => r.severity === 'S1' || r.severity === 'S2').length;
  }

  get fixedReportsCount(): number {
    return this.reports.filter(r => r.status === 'FIXED').length;
  }

  clearFilters(): void {
    this.filterStatus = '';
    this.filterSeverity = '';
    this.filterModule = '';
    this.filterUser = '';
    this.loadReports();
  }

  loadReports(): void {
    this.loading = true;
    this.errorMsg = '';
    this.diagnostics.listReports({
      status: this.filterStatus,
      severity: this.filterSeverity,
      module: this.filterModule,
      user: this.filterUser
    }).subscribe({
      next: (rows) => {
        this.reports = rows || [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.message || 'Unable to load Problem Reports. Please verify Super Admin session and backend connection.';
      }
    });
  }

  loadWeekly(): void {
    this.showWeekly = !this.showWeekly;
    if (this.showWeekly && !this.weekly) {
      this.diagnostics.getWeeklyReport(7).subscribe({
        next: (w) => { this.weekly = w; },
        error: () => { this.notifications.error('Weekly Digest', 'Failed to load weekly triage summary.'); }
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
      next: (ctx) => { this.auditContext = ctx; },
      error: () => { this.auditContext = { sentryQuery: '-', auditLogs: [] }; }
    });
  }

  saveTriage(): void {
    if (!this.selected || this.saving) return;
    this.saving = true;
    this.diagnostics.updateReport(this.selected.id, {
      status: this.editStatus,
      fixedInVersion: this.editFixedVersion,
      assignedTo: this.editAssignedTo,
      triageNotes: this.editNotes
    }).subscribe({
      next: (updated) => {
        this.saving = false;
        Object.assign(this.selected, updated);
        this.notifications.success('Triage Updated', `${updated.referenceNo} -> ${updated.status}`);
        this.loadReports();
      },
      error: () => {
        this.saving = false;
        this.notifications.error('Update Failed', 'Could not save triage changes.');
      }
    });
  }
}
