import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DiagnosticsService, scrubPii } from '../../../services/diagnostics.service';
import { AppVersionService } from '../../../services/app-version.service';
import { NotificationService } from '../../../services/notification.service';

@Component({
  selector: 'app-report-problem-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="erp-modal-backdrop" (click)="close.emit()" style="padding: 16px;">
      <div class="erp-modal" style="max-width: 640px; width: 100%; border-radius: 16px; overflow: hidden; box-shadow: 0 24px 48px rgba(15, 23, 42, 0.22); border: 1px solid #e2e8f0;" (click)="$event.stopPropagation()">
        <!-- Premium Tinted Header -->
        <div class="modal-header" style="background: linear-gradient(180deg, #ecfdf5 0%, #ffffff 100%); border-bottom: 1px solid #e2e8f0; padding: 18px 24px; display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 14px;">
            <div style="width: 42px; height: 42px; border-radius: 12px; background: #d1fae5; border: 1px solid #a7f3d0; color: #059669; display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0;">
              <i class="bi bi-bug-fill"></i>
            </div>
            <div>
              <h5 class="modal-title" style="margin: 0; font-weight: 700; color: #0f172a; font-size: 1.05rem;">Report a Problem</h5>
              <small style="color: #64748b; font-size: 12px;">Takes 30 seconds — diagnostics attach automatically</small>
            </div>
          </div>
          <button type="button" (click)="close.emit()" aria-label="Close"
                  style="width: 34px; height: 34px; border-radius: 50%; border: 1px solid #e2e8f0; background: #ffffff; color: #64748b; display: flex; align-items: center; justify-content: center; font-size: 18px; line-height: 1; cursor: pointer;">
            &times;
          </button>
        </div>

        <!-- Body -->
        <div class="modal-body" *ngIf="!submittedRef" style="padding: 20px 24px; max-height: calc(100vh - 200px); overflow-y: auto; background: #ffffff;">
          <div class="row g-3 mb-3">
            <div class="col-md-6">
              <label class="form-label fw-semibold" style="font-size: 12.5px; color: #0f172a; margin-bottom: 6px;">What were you doing? <span class="text-danger">*</span></label>
              <input type="text" class="form-control" style="height: 40px; border-radius: 10px; font-size: 13px; border-color: #cbd5e1;" [(ngModel)]="whatDoing"
                placeholder="e.g., Saving an invoice on Sales">
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold" style="font-size: 12.5px; color: #0f172a; margin-bottom: 6px;">Severity</label>
              <select class="form-select" style="height: 40px; border-radius: 10px; font-size: 13px; border-color: #cbd5e1;" [(ngModel)]="severity">
                <option value="S1">S1 — Blocks work / wrong money or GST</option>
                <option value="S2">S2 — Core task blocked (no workaround)</option>
                <option value="S3">S3 — Looks wrong / slow (workaround exists)</option>
                <option value="S4">S4 — Suggestion or minor polish</option>
              </select>
            </div>
          </div>

          <div class="mb-3">
            <label class="form-label fw-semibold" style="font-size: 12.5px; color: #0f172a; margin-bottom: 6px;">What happened? <span class="text-danger">*</span></label>
            <textarea class="form-control" rows="2" style="border-radius: 10px; font-size: 13px; border-color: #cbd5e1;" [(ngModel)]="whatHappened"
              placeholder="e.g., Page showed an error or wrong total"></textarea>
          </div>

          <div class="mb-3">
            <label class="form-label fw-semibold" style="font-size: 12.5px; color: #0f172a; margin-bottom: 6px;">What did you expect?</label>
            <input type="text" class="form-control" style="height: 40px; border-radius: 10px; font-size: 13px; border-color: #cbd5e1;" [(ngModel)]="whatExpected"
              placeholder="e.g., Invoice should save and open PDF">
          </div>

          <!-- Diagnostics & Screenshot Card (Matches Compliance/Summary Box Pattern) -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 14px;">
            <label for="includeScreenshotChk" style="display: flex; align-items: center; gap: 10px; cursor: pointer; margin: 0 0 8px 0; font-size: 13px; font-weight: 600; color: #0f172a;">
              <input type="checkbox" id="includeScreenshotChk" [(ngModel)]="includeScreenshot"
                     style="width: 16px; height: 16px; accent-color: #059669; cursor: pointer; flex-shrink: 0;">
              <span>Include screenshot <span style="font-weight: 400; color: #64748b;">(optional — uncheck if sensitive data is visible)</span></span>
            </label>
            <div style="font-size: 11.5px; color: #475569; line-height: 1.5; display: flex; flex-wrap: wrap; gap: 6px; align-items: center;">
              <span style="display: inline-flex; align-items: center; gap: 4px; color: #047857; font-weight: 600;">
                <i class="bi bi-shield-check"></i> Auto-attached (PII scrubbed):
              </span>
              <span>Screen: <strong>{{ activeTab }}</strong></span>
              <span>&bull; v{{ versionService.clientInfo.version }}</span>
              <span>&bull; {{ loggedInUser?.role || 'USER' }}</span>
              <span>&bull; Last 20 API calls &amp; console errors</span>
            </div>
          </div>
        </div>

        <div class="modal-body text-center" *ngIf="submittedRef" style="padding: 32px 24px; background: #ffffff;">
          <div style="font-size: 44px; margin-bottom: 10px;"><i class="bi bi-check-circle-fill text-success"></i></div>
          <h5 class="fw-bold" style="color: #0f172a;">Thank you! Report Submitted</h5>
          <p class="text-muted mb-2">Your reference number is:</p>
          <div class="font-mono fw-bold" style="font-size: 20px; letter-spacing: 0.5px; color: #059669;">{{ submittedRef }}</div>
          <p class="mt-2 mb-0" *ngIf="githubIssueUrl">
            GitHub Issue: <a [href]="githubIssueUrl" target="_blank" rel="noopener">{{ githubIssueUrl }}</a>
          </p>
        </div>

        <!-- Premium Tinted Footer -->
        <div class="modal-footer" style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 14px 24px; display: flex; justify-content: flex-end; gap: 10px;">
          <button type="button" class="btn btn-sm fw-semibold" (click)="close.emit()"
                  style="height: 38px; padding: 0 16px; border-radius: 10px; background: #ffffff; border: 1px solid #cbd5e1; color: #334155;">
            {{ submittedRef ? 'Close' : 'Cancel' }}
          </button>
          <button *ngIf="!submittedRef" type="button" class="btn btn-sm fw-semibold text-white" [disabled]="submitting" (click)="submit()"
                  style="height: 38px; padding: 0 18px; border-radius: 10px; background: #059669; border: 1px solid #059669;">
            <i class="bi bi-send me-1"></i> {{ submitting ? 'Sending...' : 'Submit Report' }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class ReportProblemModalComponent {
  @Input() activeTab = 'dashboard';
  @Input() currentLang = 'en';
  @Input() loggedInUser: any = null;
  @Output() close = new EventEmitter<void>();

  whatDoing = '';
  whatHappened = '';
  whatExpected = '';
  severity: 'S1' | 'S2' | 'S3' | 'S4' = 'S2';
  includeScreenshot = false;
  submitting = false;
  submittedRef = '';
  githubIssueUrl = '';

  constructor(
    private diagnostics: DiagnosticsService,
    public versionService: AppVersionService,
    private notifications: NotificationService
  ) {}

  async submit(): Promise<void> {
    if (!this.whatDoing.trim() || !this.whatHappened.trim()) {
      this.notifications.warning('Missing Details', 'Please describe what you were doing and what happened.');
      return;
    }
    this.submitting = true;
    try {
      const screenshotDataUrl = this.includeScreenshot ? await this.diagnostics.captureScreenshot() : null;
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const payload = {
        userId: String(this.loggedInUser?.id || ''),
        screenName: this.activeTab,
        routePath: typeof window !== 'undefined' ? window.location.pathname : '',
        moduleName: this.activeTab,
        appVersion: `${this.versionService.clientInfo.version} (${this.versionService.clientInfo.commit})`,
        browserInfo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 240) : '',
        screenSize: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '',
        language: this.currentLang,
        clientTimeTz: `${new Date().toISOString()} (${tz})`,
        severity: this.severity,
        whatDoing: scrubPii(this.whatDoing),
        whatHappened: scrubPii(this.whatHappened),
        whatExpected: scrubPii(this.whatExpected),
        correlationId: this.diagnostics.getLatestCorrelationId(),
        apiCallsJson: JSON.stringify(this.diagnostics.getLastApiCalls()),
        consoleErrorsJson: JSON.stringify(this.diagnostics.getLastConsoleErrors()),
        screenshotDataUrl
      };

      this.diagnostics.submitReport(payload).subscribe({
        next: (res) => {
          this.submitting = false;
          this.submittedRef = res.referenceNo || 'SUBMITTED';
          this.githubIssueUrl = res.githubIssueUrl || '';
          this.notifications.success('Report Submitted', `Reference: ${this.submittedRef}`);
        },
        error: () => {
          this.submitting = false;
          this.notifications.error('Submission Failed', 'Could not submit report. Please try again.');
        }
      });
    } catch {
      this.submitting = false;
    }
  }
}
