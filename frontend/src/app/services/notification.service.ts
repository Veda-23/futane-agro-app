import { Injectable, Optional } from '@angular/core';
import { TranslateService } from '../translate.service';
import Swal from 'sweetalert2';

/**
 * Enterprise Toast & Dialog Notification Service.
 * <p>
 * Standardizes visual feedback and user alerts across the Futane Agro ERP application using SweetAlert2 (Swal):
 * <ul>
 *   <li><b>Glassmorphic Toasts:</b> Fixed-width (410px) top-end floating toasts with gradient squircle badges,
 *       inline vector SVGs, linear progress timers, and hover-pause behavior.</li>
 *   <li><b>Theme-Aware Modals:</b> Automatically inspects {@code document.body.classList} for {@code dark-theme}
 *       to render dark slate ({@code #0f172a}) or crisp white ({@code #ffffff}) dialog surfaces.</li>
 *   <li><b>HTTP Status Error Mapping:</b> {@link #handleApiError} maps REST status codes (400, 401, 403, 404, 409, 422, 500)
 *       to contextual user-friendly titles and guidance.</li>
 *   <li><b>Accessibility Focus Assist:</b> {@link #showValidationError} automatically scrolls to and focuses
 *       the problematic input element upon dialog dismissal.</li>
 * </ul>
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  constructor(@Optional() private translateService?: TranslateService) {}

  private t(key: string, fallback: string): string {
    return this.translateService ? this.translateService.translate(key) : fallback;
  }

  /**
   * Enterprise Standard Top-Right Toast for Instant User Feedback
   * Reusable structure matching design spec:
   * - 32x32px circular solid badge with centered white icon
   * - 14px medium title (accent colored) + 13px regular subtitle (secondary gray) with 2px gap
   * - Top-right dismiss button (muted gray, hover state)
   * - 2px linear progress bar matching the accent color
   */
  /**
   * Enterprise Standard Top-Right Toast for Instant User Feedback
   * Ultra-premium Glassmorphic System:
   * - 38x38px squircle badge with gradient fill and ambient aura glow
   * - Inline vector SVGs (zero missing font glyphs)
   * - Status badge pill with live pulse dot
   * - 410px fixed width with responsive mobile adaptation
   * - Interactive: hovering pauses timer and elevates card
   */
  private showToast(
    icon: 'success' | 'info' | 'warning' | 'error',
    title: string,
    text: string = '',
    customIconHtml?: string
  ) {
    const iconSvgMap = {
      success: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
      error: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
      warning: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="8" x2="12" y2="13"></line><circle cx="12" cy="17" r="1.2" fill="#ffffff"></circle></svg>`,
      info: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="1.2" fill="#ffffff"></circle><line x1="12" y1="11" x2="12" y2="17"></line></svg>`
    };

    const closeBtnSvg = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

    const headingColor = icon === 'success' ? '#064e3b' : (icon === 'error' ? '#881337' : (icon === 'warning' ? '#78350f' : '#075985'));

    const htmlContent = `
      <div class="futane-toast-body-wrapper">
        <div class="futane-toast-heading" style="color: ${headingColor} !important; font-weight: 700 !important; font-size: 13.5px !important; display: block !important; visibility: visible !important; opacity: 1 !important;">${title}</div>
        ${text ? `<div class="futane-toast-message">${text}</div>` : ''}
      </div>
    `;

    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: icon,
      iconHtml: customIconHtml || iconSvgMap[icon] || iconSvgMap.info,
      html: htmlContent,
      showConfirmButton: false,
      showCloseButton: true,
      closeButtonHtml: closeBtnSvg,
      timer: 3800,
      timerProgressBar: true,
      didOpen: (toast) => {
        toast.onmouseenter = Swal.stopTimer;
        toast.onmouseleave = Swal.resumeTimer;
        // Bulletproof layout enforcement: prevents single-character vertical text wrapping
        toast.style.display = 'flex';
        toast.style.flexDirection = 'row';
        toast.style.alignItems = 'center';
        toast.style.width = '360px';
        toast.style.maxWidth = '420px';
        toast.style.minHeight = '52px';
        toast.style.maxHeight = '100px';
        const htmlContainer = toast.querySelector('.futane-toast-html-container') as HTMLElement;
        if (htmlContainer) {
          htmlContainer.style.display = 'flex';
          htmlContainer.style.flexDirection = 'column';
          htmlContainer.style.minWidth = '220px';
          htmlContainer.style.flex = '1 1 auto';
        }
      },
      customClass: {
        container: 'futane-toast-container-top',
        popup: `futane-toast-popup futane-toast-${icon}`,
        htmlContainer: 'futane-toast-html-container',
        timerProgressBar: `futane-toast-progress futane-toast-progress-${icon}`,
        closeButton: 'futane-toast-close',
        icon: `futane-toast-icon-wrapper futane-toast-icon-${icon}`
      },
      showClass: {
        popup: 'futane-toast-animate-in swal2-show'
      },
      hideClass: {
        popup: 'futane-toast-animate-out swal2-hide'
      }
    });
  }

  /**
   * Executive Telemetry Notification Spec
   * Title: "Executive telemetry refreshed"
   * Subtitle: "Latest records pulled from server just now."
   */
  showExecutiveTelemetryRefreshed() {
    this.success('Executive telemetry refreshed', 'Latest records pulled from server just now.');
  }

  /**
   * Backward-compatible & Enterprise Standard Methods
   */
  success(title: string, text: string = '', customIconHtml?: string) {
    this.showToast('success', title, text, customIconHtml);
  }

  error(title: string, text: string = '') {
    this.showToast('error', title, text);
  }

  warning(title: string, text: string = '') {
    this.showToast('warning', title, text);
  }

  info(title: string, text: string = '') {
    this.showToast('info', title, text);
  }

  confirmAction(title: string, text: string, confirmBtnText: string = 'Yes, Delete'): Promise<boolean> {
    const isDark = document.body.classList.contains('dark-theme');
    return Swal.fire({
      title: title,
      text: text,
      icon: 'warning',
      showCancelButton: true,
      showCloseButton: true,
      background: isDark ? '#0f172a' : '#ffffff',
      color: isDark ? '#f8fafc' : '#0f172a',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: confirmBtnText,
      cancelButtonText: 'Cancel',
      customClass: {
        popup: 'futane-dialog-popup',
        title: 'futane-dialog-title',
        htmlContainer: 'futane-dialog-text',
        confirmButton: 'futane-dialog-confirm-btn',
        cancelButton: 'futane-dialog-cancel-btn'
      }
    }).then(res => res.isConfirmed);
  }

  showSuccess(message: string = '') {
    this.success(this.t('toast.action_completed', 'Action completed'), message || this.t('toast.operation_completed', 'Operation completed.'));
  }

  showInfo(titleOrMessage: string = '', subtitle?: string) {
    if (subtitle !== undefined) {
      this.info(titleOrMessage, subtitle);
    } else {
      this.info('Information', titleOrMessage);
    }
  }

  showSaveSuccess(message: string = '') {
    this.success(this.t('toast.record_saved', 'Record saved'), message || this.t('toast.record_added_db', 'Record added to database.'));
  }

  showUpdateSuccess(message: string = '') {
    this.success(this.t('toast.record_updated', 'Record updated'), message || this.t('toast.changes_saved_db', 'Changes saved to database.'));
  }

  async showDeleteConfirm(title?: string, text?: string): Promise<boolean> {
    return this.confirmAction(
      title || this.t('toast.delete_confirm_title', 'Delete record?'),
      text || this.t('toast.delete_confirm_text', 'This action cannot be undone.'),
      this.t('toast.yes_delete', 'Yes, Delete')
    );
  }

  showDeleteSuccess(message: string = '') {
    this.success(this.t('toast.record_deleted', 'Record deleted'), message || this.t('toast.record_removed_db', 'Record removed from database.'));
  }

  showValidationError(message: string, focusElementId?: string) {
    const isDark = document.body.classList.contains('dark-theme');
    Swal.fire({
      icon: 'warning',
      title: this.t('toast.validation_error', 'Validation error'),
      text: message,
      confirmButtonColor: '#f59e0b',
      confirmButtonText: this.t('toast.fix_issue', 'Fix issue'),
      showCloseButton: true,
      background: isDark ? '#0f172a' : '#ffffff',
      color: isDark ? '#f8fafc' : '#0f172a',
      customClass: {
        popup: 'futane-dialog-popup',
        title: 'futane-dialog-title',
        htmlContainer: 'futane-dialog-text',
        confirmButton: 'futane-dialog-confirm-btn'
      }
    }).then(() => {
      if (focusElementId) {
        const el = document.getElementById(focusElementId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus();
        }
      }
    });
  }

  showWarning(title: string, message: string = '') {
    this.warning(title, message);
  }

  showError(title: string, message: string = '') {
    this.error(title, message);
  }

  handleApiError(error: any) {
    const status = error?.status;
    let title = this.t('error.title', 'Error');
    let message = error?.error?.message || error?.message || this.t('error.unexpected', 'An unexpected error occurred.');

    if (status === 400) { title = this.t('error.bad_request', 'Bad request'); }
    else if (status === 401) { title = this.t('error.unauthorized', 'Unauthorized'); message = this.t('error.session_expired_msg', 'Session expired. Please log in again.'); }
    else if (status === 403) { title = this.t('error.access_denied', 'Access denied'); message = this.t('error.access_denied_msg', 'You do not have permission to perform this action.'); }
    else if (status === 404) { title = this.t('error.not_found', 'Not found'); message = this.t('error.not_found_msg', 'The requested resource was not found.'); }
    else if (status === 409) { title = this.t('error.conflict', 'Conflict'); message = this.t('error.conflict_msg', 'A duplicate record already exists.'); }
    else if (status === 422) { title = this.t('error.validation_failed', 'Validation failed'); }
    else if (status >= 500) { title = this.t('error.server_error', 'Server error'); message = this.t('error.server_error_msg', 'Server is currently unavailable. Please try again later.'); }

    this.error(title, message);
  }

  showLoading(title: string = this.t('toast.processing', 'Processing...'), message: string = this.t('toast.please_wait', 'Please wait...')) {
    const isDark = document.body.classList.contains('dark-theme');
    Swal.fire({
      title: title,
      text: message,
      allowOutsideClick: false,
      allowEscapeKey: false,
      background: isDark ? '#0f172a' : '#ffffff',
      color: isDark ? '#f8fafc' : '#0f172a',
      customClass: {
        popup: 'futane-dialog-popup',
        title: 'futane-dialog-title',
        htmlContainer: 'futane-dialog-text'
      },
      didOpen: () => {
        Swal.showLoading();
      }
    });
  }

  hideLoading() {
    Swal.close();
  }

  showSessionExpired(onLogin: () => void) {
    const isDark = document.body.classList.contains('dark-theme');
    Swal.fire({
      icon: 'warning',
      title: this.t('toast.session_expired', 'Session expired'),
      text: this.t('toast.session_expired_inactivity', 'Your session has expired due to inactivity. Please log in again.'),
      confirmButtonText: this.t('toast.login_again', 'Login again'),
      confirmButtonColor: '#d97706',
      showCloseButton: true,
      allowOutsideClick: false,
      background: isDark ? '#0f172a' : '#ffffff',
      color: isDark ? '#f8fafc' : '#0f172a',
      customClass: {
        popup: 'futane-dialog-popup',
        title: 'futane-dialog-title',
        htmlContainer: 'futane-dialog-text',
        confirmButton: 'futane-dialog-confirm-btn'
      }
    }).then(() => {
      onLogin();
    });
  }

  showExportStart(type: string = 'Export') {
    this.info(this.t('toast.export_started', `${type} started`), this.t('toast.generating_doc', 'Generating document, please wait...'));
  }

  showExportSuccess(type: string = 'Export') {
    this.success(this.t('toast.export_completed', `${type} completed`), this.t('toast.file_downloaded', 'File generated and downloaded to device.'));
  }

  showExportFailed(type: string = 'Export', errorMsg: string = '') {
    this.error(this.t('toast.export_failed', `${type} failed`), errorMsg || this.t('toast.export_failed_msg', 'Could not complete export request.'));
  }

  showNoRecordsFound(message: string = this.t('toast.no_records_found', 'No records found.')) {
    this.info(this.t('toast.no_data', 'No data'), message);
  }

  showDataRefreshed(moduleName: string = 'Data', count?: number) {
    if (!moduleName || moduleName.toLowerCase().includes('telemetry') || moduleName.toLowerCase().includes('executive')) {
      this.showExecutiveTelemetryRefreshed();
      return;
    }
    const text = count !== undefined ? `${count} ${this.t('toast.records_synced', 'records synchronized.')}` : this.t('toast.records_synced', 'Latest records pulled from server just now.');
    this.success(`${moduleName} ${this.t('toast.refreshed', 'refreshed')}`, text);
  }
}
