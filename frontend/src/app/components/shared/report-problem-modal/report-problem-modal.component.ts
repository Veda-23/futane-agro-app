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
    <div class="erp-modal-backdrop" (click)="close.emit()">
      <div class="erp-modal" style="max-width: 640px;" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div class="modal-icon-badge"><i class="bi bi-bug-fill"></i></div>
            <div>
              <h5 class="modal-title" style="margin: 0;">Report a Problem</h5>
              <small style="opacity: 0.8;">Takes 30 seconds — diagnostics attach automatically</small>
            </div>
          </div>
          <button type="button" class="modal-close-btn" (click)="close.emit()" aria-label="Close">×</button>
        </div>

        <div class="modal-body" *ngIf="!submittedRef">
          <div class="mb-3">
            <label class="form-label fw-semibold">What were you doing? <span class="text-danger">*</span></label>
            <textarea class="form-control" rows="2" [(ngModel)]="whatDoing"
              placeholder="e.g., Saving a sales invoice on the Sales tab"></textarea>
          </div>
          <div class="mb-3">
            <label class="form-label fw-semibold">What happened? <span class="text-danger">*</span></label>
            <textarea class="form-control" rows="2" [(ngModel)]="whatHappened"
              placeholder="e.g., Page showed an error or wrong total"></textarea>
          </div>
          <div class="mb-3">
            <label class="form-label fw-semibold">What did you expect?</label>
            <textarea class="form-control" rows="2" [(ngModel)]="whatExpected"
              placeholder="e.g., Invoice should save and open PDF"></textarea>
          </div>
          <div class="mb-3">
            <label class="form-label fw-semibold">Severity</label>
            <select class="form-select" [(ngModel)]="severity">
              <option value="S1">S1 — Blocks my work / wrong money or GST / system down</option>
              <option value="S2">S2 — Core task blocked (no workaround)</option>
              <option value="S3">S3 — Looks wrong / slow (workaround exists)</option>
              <option value="S4">S4 — Suggestion or minor polish</option>
            </select>
          </div>
          <div class="form-check mb-2">
            <input class="form-check-input" type="checkbox" id="includeScreenshotChk" [(ngModel)]="includeScreenshot">
            <label class="form-check-label" for="includeScreenshotChk">
              Include screenshot (optional — uncheck if sensitive data is visible on screen)
            </label>
          </div>
          <small style="display: block; opacity: 0.75;">
            Auto-attached: screen ({{ activeTab }}), version ({{ versionService.clientInfo.version }}),
            role ({{ loggedInUser?.role || 'USER' }}), language ({{ currentLang }}), last 20 API calls &amp; console errors.
            Tokens, passwords, Aadhaar, card &amp; bank numbers are stripped automatically.
          </small>
        </div>

        <div class="modal-body text-center" *ngIf="submittedRef">
          <div style="font-size: 40px; margin-bottom: 8px;"><i class="bi bi-check-circle-fill text-success"></i></div>
          <h5>Thank you! Report Submitted</h5>
          <p class="mb-2">Your reference number is:</p>
          <div class="font-mono fw-bold" style="font-size: 20px; letter-spacing: 0.5px;">{{ submittedRef }}</div>
          <p class="mt-2 mb-0" *ngIf="githubIssueUrl">
            GitHub Issue: <a [href]="githubIssueUrl" target="_blank" rel="noopener">{{ githubIssueUrl }}</a>
          </p>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" (click)="close.emit()">
            {{ submittedRef ? 'Close' : 'Cancel' }}
          </button>
          <button *ngIf="!submittedRef" type="button" class="btn btn-primary" [disabled]="submitting" (click)="submit()">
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
