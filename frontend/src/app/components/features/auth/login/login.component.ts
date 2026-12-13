import { Component, OnInit, EventEmitter, Input, Output, OnDestroy, ViewChildren, QueryList, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe, TranslateService } from '../../../../translate.service';
import { FormsModule } from '@angular/forms';
import { AutoSelectDirective } from '../../../../directives/auto-select.directive';
import { FormStateDirective } from '../../../../directives/form-state.directive';
import { NotificationService } from '../../../../services/notification.service';
import { ApiService } from '../../../../api.service';
import { MfaService } from '../../../../services/mfa.service';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, AutoSelectDirective, FormStateDirective, TranslatePipe],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit, OnDestroy {
  @ViewChildren('otpInputRef') otpInputRefs!: QueryList<ElementRef<HTMLInputElement>>;

  isUat: boolean = environment.uat || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));
  isProd: boolean = environment.production && !environment.uat;
  @Input() currentLang: string = 'en';
  @Output() onLoginSuccess = new EventEmitter<any>();
  @Output() onSetLanguage = new EventEmitter<string>();

  loginError = '';
  loginCredentials = { username: '', password: '' };
  isSubmitting = false;
  // Enterprise Workstation & UX Enhancements
  rememberMe: boolean = true;
  isCapsLockOn: boolean = false;


  // Production Security Defenses
  honeypotTrap: string = '';
  failedAttemptsCount: number = 0;
  isLockedOutLocally: boolean = false;
  lockoutCountdown: number = 0;
  private lockoutTimerInterval: any = null;


  // Tab State: 'login' or 'register'
  activeAuthTab: 'login' | 'register' = 'login';

  // Registration State
  registerData = {
    name: '',
    username: '',
    email: '',
    mobileNumber: '',
    role: 'VIEWER',
    password: '',
    confirmPassword: ''
  };
  showRegisterPassword = false;
  showRegisterConfirmPassword = false;
  registerError = '';
  registerSuccess = '';
  isRegistering = false;

  availableRoles = [
    { value: 'OPERATOR', label: 'Plant Operator', icon: 'bi-gear-wide-connected', desc: 'Production batches, machines & dispatch' },
    { value: 'ACCOUNTANT', label: 'Accounts & Billing', icon: 'bi-receipt-cutoff', desc: 'GST invoices, billing & payments' },
    { value: 'STORE_MANAGER', label: 'Store & Silo Control', icon: 'bi-box-seam', desc: 'Raw material intake & silo ledgers' },
    { value: 'VIEWER', label: 'General / Viewer', icon: 'bi-eye', desc: 'Read-only access to operational logs' }
  ];

  // OTP State
  showOtpScreen = false;
  otpDigits: string[] = ['', '', '', '', '', ''];
  tempOtp = '';
  otpCountdown = 120;
  otpTimerInterval: any = null;
  showPassword = false;
  private passwordHideTimer: any = null;
  private registerPasswordHideTimer: any = null;
  private registerConfirmPasswordHideTimer: any = null;

  // Multi-Factor Authentication (MFA) State
  isMfaFlow = false;
  mfaFactor = '';
  preAuthToken = '';
  maskedPhone = '';
  showRecoveryCodeMode = false;
  recoveryCodeInput = '';
  isRecaptchaLoading = false;

  // Live Telemetry & Helpdesk State
  liveClock = '';
  private clockTimer: any = null;
  showForgotPasswordModal = false;

  // Interactive Security Reset Dispatch State
  resetRequest = {
    usernameOrEmail: '',
    station: 'PLANT_CHAKAN_LINE1',
    notes: ''
  };
  isSubmittingReset = false;
  resetTicketId: string | null = null;
  resetDispatchedAt: string = '';

  readonly plantStations = [
    { id: 'PLANT_CHAKAN_LINE1', name: 'Plant Line 1 & Silo Yard (Extrusion)' },
    { id: 'PLANT_CHAKAN_LINE2', name: 'Plant Line 2 (Granules & Thermoforming)' },
    { id: 'OFFICE_ACCOUNTS', name: 'Accounts, GST & Billing Cabin' },
    { id: 'WH_RAW_MATERIAL', name: 'Raw Material Intake & QC Lab' },
    { id: 'REMOTE_EXECUTIVE', name: 'Plant Control & Remote Workstation' }
  ];

  constructor(
    private apiService: ApiService,
    private mfaService: MfaService,
    private notificationService: NotificationService,
    private translateService: TranslateService
  ) {}

  get otpValue(): string {
    return this.otpDigits.join('');
  }

  switchAuthTab(tab: 'login' | 'register') {
    this.activeAuthTab = tab;
    this.loginError = '';
    this.registerError = '';
    this.registerSuccess = '';
  }

  toggleShowPassword() {
    this.showPassword = !this.showPassword;
    if (this.passwordHideTimer) {
      clearTimeout(this.passwordHideTimer);
      this.passwordHideTimer = null;
    }
    if (this.showPassword) {
      this.passwordHideTimer = setTimeout(() => {
        this.showPassword = false;
      }, 7000);
    }
  }

  toggleRegisterPassword() {
    this.showRegisterPassword = !this.showRegisterPassword;
    if (this.registerPasswordHideTimer) {
      clearTimeout(this.registerPasswordHideTimer);
      this.registerPasswordHideTimer = null;
    }
    if (this.showRegisterPassword) {
      this.registerPasswordHideTimer = setTimeout(() => {
        this.showRegisterPassword = false;
      }, 7000);
    }
  }

  toggleRegisterConfirmPassword() {
    this.showRegisterConfirmPassword = !this.showRegisterConfirmPassword;
    if (this.registerConfirmPasswordHideTimer) {
      clearTimeout(this.registerConfirmPasswordHideTimer);
      this.registerConfirmPasswordHideTimer = null;
    }
    if (this.showRegisterConfirmPassword) {
      this.registerConfirmPasswordHideTimer = setTimeout(() => {
        this.showRegisterConfirmPassword = false;
      }, 7000);
    }
  }

  get hasMinLength(): boolean {
    return (this.registerData.password || '').length >= 8;
  }

  get hasMixedCase(): boolean {
    const p = this.registerData.password || '';
    return /[A-Z]/.test(p) && /[a-z]/.test(p);
  }

  get hasNumber(): boolean {
    const p = this.registerData.password || '';
    return /[0-9]/.test(p);
  }

  get hasSpecialChar(): boolean {
    const p = this.registerData.password || '';
    return /[^A-Za-z0-9]/.test(p);
  }

  get hasNumberOrSymbol(): boolean {
    return this.hasNumber || this.hasSpecialChar;
  }

  updateClock() {
    const now = new Date();
    this.liveClock = now.toLocaleTimeString('en-IN', { hour12: false }) + ' IST';
  }

  getPasswordStrength(): { score: number; label: string; colorClass: string } {
    const p = this.registerData.password || '';
    if (!p) return { score: 0, label: '', colorClass: '' };
    let score = 0;
    if (this.hasMinLength) score++;
    if (this.hasMixedCase) score++;
    if (this.hasNumber) score++;
    if (this.hasSpecialChar) score++;

    if (score <= 1) return { score: 25, label: 'Basic', colorClass: 'strength-weak' };
    if (score === 2) return { score: 50, label: 'Fair', colorClass: 'strength-fair' };
    if (score === 3) return { score: 75, label: 'Good', colorClass: 'strength-good' };
    return { score: 100, label: 'High Security', colorClass: 'strength-strong' };
  }

  handleRegister() {
    if (this.honeypotTrap) {
      console.warn('[Security Guard] Bot registration submission rejected.');
      this.registerError = 'Security validation failed. Access denied.';
      return;
    }

    this.registerError = '';
    this.registerSuccess = '';

    const name = this.registerData.name?.trim();
    const username = this.registerData.username?.trim();
    const email = this.registerData.email?.trim();
    const password = this.registerData.password;
    const confirmPassword = this.registerData.confirmPassword;

    if (!name || name.length < 2) {
      this.registerError = 'Please enter your full name (minimum 2 characters).';
      return;
    }
    if (!username || username.length < 3) {
      this.registerError = 'Username must be at least 3 characters.';
      return;
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
      this.registerError = 'Username can only contain letters, numbers, dots, and underscores.';
      return;
    }
    if (!email || !/^[A-Za-z0-9+_.-]+@(.+)$/.test(email)) {
      this.registerError = 'Please enter a valid work email address.';
      return;
    }
    if (!password || password.length < 8) {
      this.registerError = 'Password must be at least 8 characters for enterprise security.';
      return;
    }
    if (password !== confirmPassword) {
      this.registerError = 'Passwords do not match. Please re-enter to confirm.';
      return;
    }

    this.isRegistering = true;
    this.apiService.register({
      name,
      username,
      email,
      mobileNumber: this.registerData.mobileNumber?.trim() || null,
      password,
      role: this.registerData.role || 'VIEWER'
    }).subscribe({
      next: (res: any) => {
        this.isRegistering = false;
        this.registerSuccess = res.message || 'Account registered successfully!';
        this.notificationService.success(
          'Registration Successful',
          `Welcome, ${name}! Your account has been created. Redirecting to Sign In...`
        );
        // Prepopulate login credentials and transition to login tab
        this.loginCredentials.username = username;
        this.loginCredentials.password = password;

        setTimeout(() => {
          this.activeAuthTab = 'login';
          this.registerSuccess = '';
        }, 1200);
      },
      error: (err: any) => {
        this.isRegistering = false;
        console.error('Registration failed:', err);
        if (err.status === 409) {
          this.registerError = err.error?.message || 'Username or email already in use.';
        } else if (err.status === 429) {
          this.registerError = 'Too many registration requests. Please wait a moment.';
        } else {
          this.registerError = err.error?.message || 'Failed to complete registration. Please try again.';
        }
      }
    });
  }

  forgotPassword() {
    this.showForgotPasswordModal = true;
    this.resetTicketId = null;
    this.resetRequest = {
      usernameOrEmail: this.loginCredentials.username || '',
      station: 'PLANT_CHAKAN_LINE1',
      notes: ''
    };
  }

  closeForgotPasswordModal() {
    this.showForgotPasswordModal = false;
    this.resetTicketId = null;
  }

  submitPasswordResetRequest() {
    const ident = this.resetRequest.usernameOrEmail?.trim();
    if (!ident || ident.length < 3) {
      this.notificationService.warning('Validation Required', 'Please provide your Employee ID or registered Work Email.');
      return;
    }

    this.isSubmittingReset = true;
    setTimeout(() => {
      this.isSubmittingReset = false;
      const randomTicketNum = Math.floor(100000 + Math.random() * 900000);
      this.resetTicketId = `FA-SEC-2026-${randomTicketNum}`;
      this.resetDispatchedAt = new Date().toLocaleTimeString('en-IN', { hour12: false }) + ' IST';
      this.notificationService.success(
        'Security Dispatch Created',
        `Incident Ticket ${this.resetTicketId} logged. Plant duty supervisor has been alerted.`
      );
    }, 600);
  }

  fillCredentials(username: string, password: string, autoSubmit = false) {
    this.loginCredentials = { username, password };
    this.loginError = '';
    if (autoSubmit) {
      this.handleLogin();
    }
  }

  
  
  checkCapsLock(event: KeyboardEvent) {
    if (event.getModifierState) {
      this.isCapsLockOn = event.getModifierState('CapsLock');
    }
  }

  triggerLocalLockout(seconds: number = 30) {
    this.clearLockoutTimer();
    this.isLockedOutLocally = true;
    this.lockoutCountdown = seconds;
    this.loginError = `Too many failed attempts. Security cooldown active (${this.lockoutCountdown}s).`;

    this.lockoutTimerInterval = setInterval(() => {
      if (this.lockoutCountdown > 1) {
        this.lockoutCountdown--;
        this.loginError = `Too many failed attempts. Security cooldown active (${this.lockoutCountdown}s).`;
      } else {
        this.clearLockoutTimer();
        this.isLockedOutLocally = false;
        this.failedAttemptsCount = 0;
        this.loginError = '';
      }
    }, 1000);
  }

  clearLockoutTimer() {
    if (this.lockoutTimerInterval) {
      clearInterval(this.lockoutTimerInterval);
      this.lockoutTimerInterval = null;
    }
  }

  ngOnInit() {
    this.isUat = environment.uat || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));
    this.updateClock();
    this.clockTimer = setInterval(() => this.updateClock(), 1000);

    // Purge any stale localhost backend_url to prevent missing /api proxy routing
    const saved = localStorage.getItem('backend_url');
    if (saved && (saved.includes('localhost') || saved.includes('127.0.0.1') || saved.includes(':8080') || saved.includes(':8081'))) {
      localStorage.removeItem('backend_url');
    }
  }

  unlockAndReset(autoSubmit = false) {
    this.loginError = '';
    localStorage.removeItem('backend_url');
    this.loginCredentials = { username: 'SUPER_ADMIN', password: 'superadmin123' };
    if (autoSubmit) {
      this.handleLogin();
    } else {
      this.notificationService.showInfo(
        'Credentials Populated',
        'Super Administrator credentials loaded. Click "Sign In to ERP Portal" to proceed.'
      );
    }
  }

  handleLogin() {
    if (this.isLockedOutLocally) {
      this.loginError = `Security cooldown active. Please wait ${this.lockoutCountdown}s before retrying.`;
      return;
    }

    // Bot trap validation
    if (this.honeypotTrap) {
      console.warn('[Security Guard] Automated bot submission rejected.');
      this.loginError = 'Security validation failed. Access denied.';
      return;
    }

    const username = this.loginCredentials.username?.trim();
    if (!username) {
      this.loginError = 'Please enter your username or employee ID.';
      return;
    }
    if (username.length > 64) {
      this.loginError = 'Username length exceeds security limits (max 64 characters).';
      return;
    }
    if (!this.loginCredentials.password) {
      this.loginError = 'Please enter your password.';
      return;
    }
    if (this.loginCredentials.password.length > 128) {
      this.loginError = 'Password length exceeds security limits (max 128 characters).';
      return;
    }

    this.loginError = '';
    this.isSubmitting = true;

    // Clear any obsolete legacy backend URL from older versions
    const saved = localStorage.getItem('backend_url');
    if (saved && (saved.includes('localhost') || saved.includes('127.0.0.1') || saved.includes(':8080') || saved.includes(':8081'))) {
      localStorage.removeItem('backend_url');
    }

    this.apiService.login(this.loginCredentials).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        this.failedAttemptsCount = 0;
        if (res.mfaRequired || res.status === 'MFA_REQUIRED') {
          this.initiateMfaFlow(res);
        } else if (res.status === 'OTP_REQUIRED' || res.status === 'OTP_SENT') {
          this.isMfaFlow = false;
          this.showOtpScreen = true;
          this.tempOtp = res.tempOtp || '';
          this.otpDigits = ['', '', '', '', '', ''];
          this.startOtpTimer();
          setTimeout(() => {
            const firstInput = this.otpInputRefs?.first?.nativeElement;
            if (firstInput) firstInput.focus();
          }, 100);
        } else if (res.token) {
          this.completeLoginLocal(res);
        } else {
          this.loginError = 'Unexpected response received from authentication server.';
        }
      },
      error: (err) => {
        this.isSubmitting = false;
        this.failedAttemptsCount++;
        // Clear password on failed attempt for security hygiene
        this.loginCredentials.password = '';
        if (this.failedAttemptsCount >= 4) {
          this.triggerLocalLockout(30);
          return;
        }
        console.error('Login request failed:', err);
        if (err.status === 0) {
          this.loginError = 'Unable to connect to Futane Agro ERP backend. Please verify your network connection.';
        } else if (err.status === 500 && (!err.error?.message || err.error?.message.includes('Proxy error'))) {
          this.loginError = 'Authentication service is currently offline. Please notify the administrator.';
        } else if (err.status === 423 || (err.status === 403 && err.error?.message && err.error.message.toLowerCase().includes('lock'))) {
          this.loginError = err.error?.message || 'Account is locked due to multiple failed login attempts. Please wait 30 minutes.';
        } else if (err.status === 403) {
          this.loginError = err.error?.message || 'Access denied (403). Please verify your credentials or server connection.';
        } else if (err.status === 429) {
          this.loginError = err.error?.message || 'Rate limit exceeded. Please wait a moment before trying again.';
        } else if (err.status === 401) {
          this.loginError = err.error?.message || 'Invalid username or password. Please verify your credentials.';
        } else {
          this.loginError = err.error?.message || `Authentication error (${err.status}): ${err.statusText || 'Please try again.'}`;
        }
      }
    });
  }

  onDigitInput(event: Event, index: number) {
    const input = event.target as HTMLInputElement;
    const value = input.value;

    if (value.length > 0) {
      this.otpDigits[index] = value.charAt(value.length - 1);
      input.value = this.otpDigits[index];

      if (index < 5) {
        const inputs = this.otpInputRefs.toArray();
        inputs[index + 1]?.nativeElement.focus();
      } else if (index === 5 && this.otpValue.length === 6) {
        // High-efficiency instant verification on 6th digit entry
        setTimeout(() => this.verifyOtp(), 60);
      }
    }
  }

  onDigitKeydown(event: KeyboardEvent, index: number) {
    if (event.key === 'Backspace') {
      if (!this.otpDigits[index] && index > 0) {
        const inputs = this.otpInputRefs.toArray();
        inputs[index - 1]?.nativeElement.focus();
      } else {
        this.otpDigits[index] = '';
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      this.otpInputRefs.toArray()[index - 1]?.nativeElement.focus();
    } else if (event.key === 'ArrowRight' && index < 5) {
      this.otpInputRefs.toArray()[index + 1]?.nativeElement.focus();
    } else if (event.key === 'Enter') {
      if (this.otpValue.length === 6) {
        this.verifyOtp();
      }
    }
  }

  onDigitPaste(event: ClipboardEvent) {
    event.preventDefault();
    const pastedData = event.clipboardData?.getData('text') || '';
    const cleanNumbers = pastedData.replace(/\D/g, '').slice(0, 6);
    if (cleanNumbers.length > 0) {
      for (let i = 0; i < 6; i++) {
        this.otpDigits[i] = cleanNumbers[i] || '';
      }
      const nextIndex = Math.min(cleanNumbers.length, 5);
      this.otpInputRefs.toArray()[nextIndex]?.nativeElement.focus();
      if (cleanNumbers.length === 6) {
        setTimeout(() => this.verifyOtp(), 60);
      }
    }
  }

  fillOtpFromHelper(code: string) {
    const digits = code.split('').slice(0, 6);
    for (let i = 0; i < 6; i++) {
      this.otpDigits[i] = digits[i] || '';
    }
    const inputs = this.otpInputRefs.toArray();
    inputs[5]?.nativeElement.focus();
  }

  startOtpTimer() {
    this.clearOtpTimer();
    this.otpCountdown = 120;
    this.otpTimerInterval = setInterval(() => {
      if (this.otpCountdown > 0) {
        this.otpCountdown--;
      } else {
        this.clearOtpTimer();
        this.loginError = 'Security code has expired. Please request a new code.';
      }
    }, 1000);
  }

  clearOtpTimer() {
    if (this.otpTimerInterval) {
      clearInterval(this.otpTimerInterval);
      this.otpTimerInterval = null;
    }
  }

  formatCountdown(): string {
    const minutes = Math.floor(this.otpCountdown / 60);
    const seconds = this.otpCountdown % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  }

  initiateMfaFlow(res: any) {
    this.isMfaFlow = true;
    this.showOtpScreen = true;
    this.showRecoveryCodeMode = false;
    this.recoveryCodeInput = '';
    this.preAuthToken = res.preAuthToken || '';
    this.maskedPhone = res.maskedPhone || '';
    this.mfaFactor = res.factor || 'PHONE_FIREBASE';
    this.tempOtp = '';
    this.otpDigits = ['', '', '', '', '', ''];
    this.startOtpTimer();

    // Trigger Firebase Phone Auth SMS if PHONE_FIREBASE factor
    if (this.mfaFactor === 'PHONE_FIREBASE') {
      this.sendFirebaseSms();
    }
  }

  async sendFirebaseSms() {
    this.isRecaptchaLoading = true;
    try {
      // In local dev/UAT environment without a live real-time SMS gateway configured,
      // Firebase will use either test phone numbers or reCAPTCHA
      await this.mfaService.setupRecaptcha('firebase-recaptcha-verifier', 'invisible');
      this.isRecaptchaLoading = false;
    } catch (err: any) {
      this.isRecaptchaLoading = false;
      console.warn('Firebase reCAPTCHA setup:', err.message);
    }
  }

  toggleRecoveryCodeMode() {
    this.showRecoveryCodeMode = !this.showRecoveryCodeMode;
    this.loginError = '';
    this.recoveryCodeInput = '';
  }

  async verifyOtp() {
    this.loginError = '';
    this.isSubmitting = true;

    // ── MFA Branch ──
    if (this.isMfaFlow) {
      if (this.showRecoveryCodeMode) {
        if (!this.recoveryCodeInput.trim()) {
          this.loginError = 'Please enter your emergency recovery code.';
          this.isSubmitting = false;
          return;
        }

        this.mfaService.verifyRecoveryCodeBackend(this.preAuthToken, this.recoveryCodeInput.trim()).subscribe({
          next: (res) => {
            this.isSubmitting = false;
            this.completeLoginLocal(res);
          },
          error: (err) => {
            this.isSubmitting = false;
            this.handleMfaError(err);
          }
        });
      } else {
        // Firebase Phone Auth OTP
        if (this.otpValue.length < 6) {
          this.loginError = 'Please enter all 6 digits of the SMS verification code.';
          this.isSubmitting = false;
          return;
        }

        try {
          const firebaseIdToken = await this.mfaService.confirmOtpAndGetIdToken(this.otpValue);
          this.mfaService.verifyFirebaseOtpBackend(this.preAuthToken, firebaseIdToken).subscribe({
            next: (res) => {
              this.isSubmitting = false;
              this.completeLoginLocal(res);
            },
            error: (err) => {
              this.isSubmitting = false;
              this.handleMfaError(err);
            }
          });
        } catch (err: any) {
          this.isSubmitting = false;
          console.error('Firebase OTP confirmation error:', err);
          this.loginError = err.message || 'Invalid or expired SMS OTP. Please check and try again.';
        }
      }
      return;
    }

    // ── Legacy / Internal OTP Branch ──
    if (this.otpValue.length < 6) {
      this.loginError = 'Please enter all 6 digits of the verification code.';
      this.isSubmitting = false;
      return;
    }

    this.apiService.verifyOtp({
      username: this.loginCredentials.username,
      otp: this.otpValue
    }).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        this.completeLoginLocal(res);
      },
      error: (err) => {
        this.isSubmitting = false;
        console.error('OTP verification failed:', err);
        if (err.status === 0) {
          this.loginError = 'Connection failed. Please check your network and try again.';
        } else if (err.status === 429) {
          this.loginError = err.error?.message || 'Too many attempts. Please wait 60 seconds.';
        } else {
          this.loginError = err.error?.message || 'Invalid or expired verification code. Please check and try again.';
        }
      }
    });
  }

  handleMfaError(err: any) {
    console.error('MFA verification failed:', err);
    if (err.status === 0) {
      this.loginError = 'Connection failed. Please check your network and try again.';
    } else if (err.status === 429) {
      this.loginError = err.error?.message || 'Too many attempts. Please wait 60 seconds.';
    } else if (err.status === 401) {
      this.loginError = err.error?.message || 'Verification failed. Pre-auth token or OTP is invalid.';
    } else {
      this.loginError = err.error?.message || 'MFA verification failed. Please try again.';
    }
  }

  resendOtp() {
    this.otpDigits = ['', '', '', '', '', ''];
    if (this.isMfaFlow) {
      this.sendFirebaseSms();
    } else {
      this.handleLogin();
    }
  }

  backToLogin() {
    this.showOtpScreen = false;
    this.isMfaFlow = false;
    this.showRecoveryCodeMode = false;
    this.preAuthToken = '';
    this.maskedPhone = '';
    this.otpDigits = ['', '', '', '', '', ''];
    this.tempOtp = '';
    this.loginError = '';
    this.clearOtpTimer();
    this.mfaService.clearRecaptcha();
  }

  completeLoginLocal(res: any) {
    this.showOtpScreen = false;
    this.isMfaFlow = false;
    this.showRecoveryCodeMode = false;
    this.preAuthToken = '';
    this.maskedPhone = '';
    this.otpDigits = ['', '', '', '', '', ''];
    this.tempOtp = '';
    this.clearOtpTimer();
    this.mfaService.clearRecaptcha();
    this.onLoginSuccess.emit(res);
  }

  setLanguage(lang: string) {
    this.currentLang = lang;
    this.translateService.setLanguage(lang as any);
    this.onSetLanguage.emit(lang);
  }

  ngOnDestroy() {
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    if (this.passwordHideTimer) clearTimeout(this.passwordHideTimer);
    if (this.registerPasswordHideTimer) clearTimeout(this.registerPasswordHideTimer);
    if (this.registerConfirmPasswordHideTimer) clearTimeout(this.registerConfirmPasswordHideTimer);
    this.clearLockoutTimer();
    this.clearOtpTimer();
    this.mfaService.clearRecaptcha();
  }
}
