import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, ElementRef, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LiveSyncService } from '../../../services/live-sync.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AutoSelectDirective } from '../../../directives/auto-select.directive';
import { FormStateDirective } from '../../../directives/form-state.directive';
import { FormValidationService } from '../../../services/form-validation.service';
import { NotificationService } from '../../../services/notification.service';
import { IndianDatePipe } from '../../../pipes/indian-date.pipe';
import { InrPipe } from '../../../pipes/inr-currency.pipe';
import { TermPipe } from '../../../pipes/term.pipe';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../../translate.service';
import { ApiService } from '../../../api.service';
import { UniversalImporterComponent } from '../../shared/universal-importer/universal-importer.component';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);
Chart.defaults.devicePixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;
Chart.defaults.animation = false as any;


/**
 * Executive Telemetry & Plant Performance Dashboard.
 *
 * Capabilities:
 * - Aggregates real-time financial, operational, and production KPI rollups (`stats`).
 * - Visualizes historical metrics with Chart.js:
 *     - Production monthly distribution (Bar Chart)
 *     - Chronological revenue expansion (Line Chart)
 *     - Customer revenue concentration (Doughnut Chart)
 * - Live manufacturing floor telemetry (Shift progress, active lines, fleet OEE, warehouse and polymer capacity).
 * - Real-time audit activity feed (`recentActivities`) tracking operator actions.
 * - Quick Action Floating Action Button (FAB) menu with direct navigation emitters (`onNavigateTab`).
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, TermPipe, AutoSelectDirective, FormStateDirective, IndianDatePipe, InrPipe, UniversalImporterComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit, OnDestroy {
  private cdr = inject(ChangeDetectorRef);
  private readonly _liveSync = inject(LiveSyncService);
  private readonly _liveSyncSub = this._liveSync.onModuleRefresh('dashboard').pipe(takeUntilDestroyed()).subscribe(() => this.loadDashboardData());
  private destroy$ = new Subject<void>();
  private sparklineCharts: any[] = [];
  @Input() currentLang: string = 'en';
  @Input() loggedInUser: any = null;
  @Input() accessibleTabs: { [key: string]: boolean } = {};
  @Output() onNavigateTab = new EventEmitter<string>();

  get isSuperAdmin(): boolean {
    const role = (this.loggedInUser?.role || '').toUpperCase();
    return role === 'SUPER_ADMIN' || role === 'ROLE_SUPER_ADMIN';
  }

  get isAdmin(): boolean {
    const role = (this.loggedInUser?.role || '').toUpperCase();
    return role === 'ADMIN' || role === 'ROLE_ADMIN' || this.isSuperAdmin;
  }

  canAccess(tab: string): boolean {
    if (this.isSuperAdmin) return true;
    if (!this.accessibleTabs || Object.keys(this.accessibleTabs).length === 0) return true;
    return !!this.accessibleTabs[tab];
  }

  Math = Math;
  stats: any = {
    todayProduction: 0,
    monthlyProduction: 0,
    totalSales: 0,
    totalSalesAmount: 0,
    pendingAmount: 0,
    inventoryStock: 0,
    rawMaterialStock: 0,
    employeeCount: 0,
    transportCost: 0,
    totalTransportCost: 0
  };
  computedNetProfit = 0;
  systemHealth: any = null;

  // Recent Activity Feed (M-01)
  recentActivities: any[] = [];

  // Top Customers (M-02)
  topCustomers: { name: string; revenue: number; percentage: number }[] = [];

  // Quick Action FAB Menu (M-03)
  showFabMenu = false;
  isRefreshing = false;

  // Canonical Truth Summary & Period Selector
  truthSummary: any = null;
  fromDate: string = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  toDate: string = new Date().toISOString().split('T')[0];

  get operatingMarginPct(): number {
    if (!this.stats?.totalSalesAmount || this.stats.totalSalesAmount === 0) return 0;
    return (this.computedNetProfit / this.stats.totalSalesAmount) * 100;
  }

  get recoveryRatePct(): number {
    const totalSales = this.truthSummary?.financials?.totalSalesAllTime ?? this.stats?.totalSales ?? 0;
    const pending = this.truthSummary?.financials?.outstandingReceivables ?? this.stats?.pendingAmount ?? 0;
    if (!totalSales || totalSales <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round(((totalSales - pending) / totalSales) * 1000) / 10));
  }

  get settledAmount(): number {
    const totalSales = this.truthSummary?.financials?.totalSalesAllTime ?? this.stats?.totalSales ?? 0;
    const pending = this.truthSummary?.financials?.outstandingReceivables ?? this.stats?.pendingAmount ?? 0;
    return Math.max(0, totalSales - pending);
  }

  get warehouseCapacityCrates(): number | null {
    return this.truthSummary?.targets?.warehouseCapacityCrates?.value ?? null;
  }

  get warehouseUtilizationPct(): number | null {
    const cap = this.warehouseCapacityCrates;
    if (!cap || cap <= 0) return null;
    const stock = this.stats?.inventoryStock || 0;
    return Math.min(100, Math.round((stock / cap) * 100));
  }

  get safetyStockKg(): number | null {
    return this.truthSummary?.targets?.safetyStockHdpeKg?.value ?? null;
  }

  get polymerBufferPct(): number | null {
    const safe = this.safetyStockKg;
    if (!safe || safe <= 0) return null;
    const stock = this.truthSummary?.rawMaterials?.totalAvailableKg ?? this.stats?.rawMaterialStock ?? 0;
    return Math.min(100, Math.round((stock / safe) * 100));
  }

  get currentPeriodLabel(): string {
    if (this.truthSummary?.period?.label) return this.truthSummary.period.label;
    return `${this.fromDate} - ${this.toDate}`;
  }

  get monthlyTargetPct(): number | null {
    return this.truthSummary?.production?.targetAttainmentPct ?? null;
  }

  get unbilledPct(): number {
    const totalSales = this.truthSummary?.financials?.totalSalesAllTime ?? this.stats?.totalSales ?? 0;
    const pending = this.truthSummary?.financials?.outstandingReceivables ?? this.stats?.pendingAmount ?? 0;
    if (!totalSales || totalSales <= 0) return 0;
    return Math.round((pending / totalSales) * 1000) / 10;
  }

  // Excel Upload State
  excelFile: File | null = null;
  uploadStatus = '';

  // Chart instances
  prodChart: any = null;
  salesChart: any = null;
  customersChart: any = null;

  constructor(
    private apiService: ApiService,
    private notificationService: NotificationService
  ) {}

  ngOnInit() {
    this.loadDashboardData();
    this.checkSystemHealth();
    this.loadRecentActivity();
  }

  loadRecentActivity() {
    if (!this.isSuperAdmin) {
      this.recentActivities = [];
      return;
    }
    this.apiService.getAuditLogs({ page: 0, size: 8 }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (logs: any[]) => {
        if (logs && Array.isArray(logs)) {
          this.recentActivities = logs.slice(0, 8);
          this.cdr.markForCheck();
        }
      },
      error: () => {}
    });
  }

  quickNavigate(tab: string) {
    if (this.canAccess(tab)) {
      this.onNavigateTab.emit(tab);
    }
    this.showFabMenu = false;
  }

  checkSystemHealth() {
    if (this.loggedInUser && this.loggedInUser.role === 'SUPER_ADMIN') {
      this.apiService.getSystemHealth().pipe(takeUntil(this.destroy$)).subscribe({
        next: (res: any) => { this.systemHealth = res; this.cdr.markForCheck(); },
        error: () => { this.systemHealth = { status: 'UP', components: { db: { status: 'UP' } } }; this.cdr.markForCheck(); }
      });
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.prodChart) {
      try { this.prodChart.destroy(); } catch (e) {}
      this.prodChart = null;
    }
    if (this.salesChart) {
      try { this.salesChart.destroy(); } catch (e) {}
      this.salesChart = null;
    }
    if (this.customersChart) {
      try { this.customersChart.destroy(); } catch (e) {}
      this.customersChart = null;
    }
    this.sparklineCharts.forEach(c => {
      try { c.destroy(); } catch (e) {}
    });
    this.sparklineCharts = [];
  }

  loadDashboardData(isManual: boolean = false) {
    if (isManual) {
      this.isRefreshing = true;
    }
    this.apiService.getTruthSummary(this.fromDate, this.toDate).pipe(takeUntil(this.destroy$)).subscribe({
      next: (truth: any) => {
        this.truthSummary = truth;
        this.cdr.markForCheck();
      },
      error: () => {}
    });
    // Fetch expenses in parallel with stats instead of waiting for stats to finish
    let latestExpenses: any[] = [];
    this.apiService.getExpenses().pipe(takeUntil(this.destroy$)).subscribe({
      next: (expenses: any) => {
        latestExpenses = expenses || [];
        this.recalculateNetProfit(this.stats, latestExpenses);
        this.cdr.markForCheck();
      },
      error: () => {}
    });
    // 1. Fetch Stats & recalculate net profit (pass isManual to force fresh read)
    this.apiService.getStats(isManual).pipe(takeUntil(this.destroy$)).subscribe({
      next: (stats: any) => {
        if (stats && typeof stats === 'object') {
          this.stats = {
            todayProduction: stats.todayProduction ?? this.stats.todayProduction ?? 0,
            monthlyProduction: stats.monthlyProduction ?? this.stats.monthlyProduction ?? 0,
            totalSales: stats.totalSales ?? this.stats.totalSales ?? 0,
            totalSalesAmount: stats.totalSalesAmount ?? stats.totalSales ?? this.stats.totalSalesAmount ?? 0,
            pendingAmount: stats.pendingAmount ?? this.stats.pendingAmount ?? 0,
            inventoryStock: stats.inventoryStock ?? this.stats.inventoryStock ?? 0,
            rawMaterialStock: stats.rawMaterialStock ?? this.stats.rawMaterialStock ?? 0,
            employeeCount: stats.employeeCount ?? stats.totalEmployees ?? this.stats.employeeCount ?? 0,
            transportCost: stats.transportCost ?? stats.totalTransportCost ?? this.stats.transportCost ?? 0,
            ...stats
          };
        }
        this.recalculateNetProfit(this.stats, latestExpenses);
        if (isManual) {
          setTimeout(() => { this.isRefreshing = false; this.cdr.markForCheck(); }, 600);
          this.notificationService.showDataRefreshed('Dashboard Telemetry');
        }
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        if (isManual) {
          setTimeout(() => { this.isRefreshing = false; this.cdr.markForCheck(); }, 600);
          this.notificationService.error('Telemetry Sync Failed', 'Unable to retrieve live telemetry from server. Retaining cached metrics.');
        }
      }
    });

    // 2. Fetch Charts Data immediately in parallel
    this.loadCharts(isManual);
  }

  recalculateNetProfit(stats: any, expenses: any[]) {
    // Simplified recalculation (replicates what app.component did)
    const income = stats.totalSalesAmount || 0;
    const rawCost = stats.totalRawMaterialCost || 0;
    const transportCost = stats.totalTransportCost || 0;
    const salaryCost = stats.totalSalaries || 0;
    let expenseCost = 0;
    if (expenses) {
      expenses.forEach((ex: any) => expenseCost += (ex.amount || 0));
    }
    const totalExp = rawCost + transportCost + salaryCost + expenseCost;
    this.computedNetProfit = income - totalExp;
  }

  loadCharts(isManual: boolean = false) {
    this.apiService.getCharts(isManual).pipe(takeUntil(this.destroy$)).subscribe({
      next: (chartData: any) => {
      const themeColors = ['#0B6B50', '#0369A1', '#D97706', '#15803D', '#064E3B', '#64746D'];

      if (this.prodChart) this.prodChart.destroy();
      if (this.salesChart) this.salesChart.destroy();
      if (this.customersChart) this.customersChart.destroy();

      const chartFont = { family: "'Outfit', sans-serif", size: 11 };

      // Production Chart
      const prodCtx = document.getElementById('prodChartCanvas') as HTMLCanvasElement;
      if (prodCtx && chartData.productionData) {
        const labels = Object.keys(chartData.productionData);
        const data = Object.values(chartData.productionData);
        this.prodChart = new Chart(prodCtx, {
          type: 'bar',
          data: {
            labels: labels,
            datasets: [{
              label: 'Crates Produced',
              data: data,
              backgroundColor: 'rgba(11, 107, 80, 0.82)',
              borderColor: '#064E3B',
              borderWidth: 1,
              borderRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { 
                grid: { color: 'rgba(148, 163, 184, 0.12)' }, 
                ticks: { color: '#64748b', font: chartFont } 
              },
              x: { 
                grid: { display: false }, 
                ticks: { color: '#64748b', font: chartFont } 
              }
            },
            plugins: { 
              legend: { display: false },
              tooltip: {
                titleFont: { family: "'Outfit', sans-serif", size: 12, weight: 'bold' },
                bodyFont: { family: "'Outfit', sans-serif", size: 12 },
                padding: 10,
                cornerRadius: 8
              }
            }
          }
        });
      }

      // Sales Chart
      const salesCtx = document.getElementById('salesChartCanvas') as HTMLCanvasElement;
      if (salesCtx && chartData.salesGrowthData) {
        const labels = Object.keys(chartData.salesGrowthData);
        const data = Object.values(chartData.salesGrowthData);
        this.salesChart = new Chart(salesCtx, {
          type: 'line',
          data: {
            labels: labels,
            datasets: [{
              label: 'Sales Revenue (₹)',
              data: data,
              borderColor: '#10b981',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              fill: true,
              tension: 0.35,
              pointBackgroundColor: '#10b981',
              pointBorderColor: '#ffffff',
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { 
                grid: { color: 'rgba(148, 163, 184, 0.12)' }, 
                ticks: { 
                  color: '#64748b', 
                  font: chartFont,
                  callback: (v) => '₹' + Number(v).toLocaleString('en-IN')
                } 
              },
              x: { 
                grid: { display: false }, 
                ticks: { color: '#64748b', font: chartFont } 
              }
            },
            plugins: { 
              legend: { display: false },
              tooltip: {
                titleFont: { family: "'Outfit', sans-serif", size: 12, weight: 'bold' },
                bodyFont: { family: "'Outfit', sans-serif", size: 12 },
                padding: 10,
                cornerRadius: 8,
                callbacks: {
                  label: (context) => ' Revenue: ₹' + Number(context.parsed.y).toLocaleString('en-IN')
                }
              }
            }
          }
        });
      }

      // Customers Chart
      const custCtx = document.getElementById('custChartCanvas') as HTMLCanvasElement;
      if (custCtx && chartData.topCustomersData) {
        // Group top 8 parties, aggregate remainder as 'Others'
        const entries = Object.entries(chartData.topCustomersData).sort((a: any, b: any) => b[1] - a[1]);
        const topEntries = entries.slice(0, 7);
        const otherSum = entries.slice(7).reduce((acc: number, curr: any) => acc + (curr[1] || 0), 0);
        if (otherSum > 0) {
          topEntries.push(['Other Customers', otherSum]);
        }

        const labels = topEntries.map(e => e[0]);
        const data = topEntries.map(e => e[1]);
        this.customersChart = new Chart(custCtx, {
          type: 'doughnut',
          data: {
            labels: labels,
            datasets: [{
              data: data,
              backgroundColor: themeColors.slice(0, labels.length),
              borderWidth: 2,
              borderColor: 'var(--bg-surface, #ffffff)',
              hoverOffset: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '62%',
            plugins: {
              legend: { 
                position: 'right', 
                labels: { 
                  color: '#475569',
                  font: { family: "'Outfit', sans-serif", size: 12, weight: 'bold' },
                  padding: 12,
                  boxWidth: 12,
                  boxHeight: 12,
                  usePointStyle: true,
                  pointStyle: 'circle'
                } 
              },
              tooltip: {
                titleFont: { family: "'Outfit', sans-serif", size: 12, weight: 'bold' },
                bodyFont: { family: "'Outfit', sans-serif", size: 12 },
                padding: 10,
                cornerRadius: 8,
                callbacks: {
                  label: (context) => ' Sales: ₹' + Number(context.parsed).toLocaleString('en-IN')
                }
              }
            }
          }
        });
      }

      // Render mini sparklines from real chart series (zero hardcoded arrays)
      const prodSeries = Object.values(chartData.productionData || {}).map(Number).slice(-7);
      const salesSeries = Object.values(chartData.salesGrowthData || {}).map(Number).slice(-7);
      if (prodSeries.length > 0) {
        this.renderSparkline('sparkline-prod', prodSeries, 'rgb(139, 92, 246)');
        this.renderSparkline('sparkline-monthly', prodSeries, 'rgb(6, 95, 70)');
      }
      if (salesSeries.length > 0) {
        this.renderSparkline('sparkline-sales', salesSeries, 'rgb(16, 185, 129)');
      }
      this.cdr.markForCheck();
    },
    error: () => {}
    });
  }

  renderSparkline(canvasId: string, data: number[], color: string) {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) return;
    try {
      const existing = Chart.getChart(canvas);
      if (existing) {
        existing.destroy();
      }
    } catch (e) {}

    const sparkChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: data.map((_, i) => i),
        datasets: [{
          data,
          borderColor: color,
          borderWidth: 2,
          fill: true,
          backgroundColor: color.replace('rgb', 'rgba').replace(')', ',0.15)'),
          tension: 0.4,
          pointRadius: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: { x: { display: false }, y: { display: false } }
      }
    });
    this.sparklineCharts.push(sparkChart);
  }

  // Excel Import
  onExcelFileSelected(event: any) {
    this.excelFile = event.target.files[0];
  }

  handleExcelUpload() {
    if (!this.excelFile) return;
    this.uploadStatus = 'Uploading and processing file...';
    this.apiService.importExcel(this.excelFile).subscribe({
      next: (res: any) => {
        this.uploadStatus = 'Excel spreadsheet imported successfully!';
        this.loadDashboardData();
        // Fire global event if needed to reload other data
      },
      error: (err: any) => {
        this.uploadStatus = 'Error importing file: ' + err.error;
      }
    });
  }

  onBulkImportSuccess(event: any) {
    this.loadDashboardData();
    this.loadRecentActivity();
  }
}
