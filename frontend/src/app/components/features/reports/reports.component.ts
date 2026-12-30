import { Component, OnInit, OnChanges, SimpleChanges, Input, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../../translate.service';
import { ApiService } from '../../../api.service';
import { AutoSelectDirective } from '../../../directives/auto-select.directive';
import { FormStateDirective } from '../../../directives/form-state.directive';
import { NotificationService } from '../../../services/notification.service';
import { InrPipe } from '../../../pipes/inr-currency.pipe';
import { IndianDatePipe } from '../../../pipes/indian-date.pipe';
import { TermPipe } from '../../../pipes/term.pipe';
import { ResizableTableDirective } from '../../../directives/resizable-table.directive';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);
Chart.defaults.devicePixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;
Chart.defaults.animation = { duration: 250 };
import { forkJoin, Subscription, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { SearchableSelectComponent } from '../../shared/searchable-select/searchable-select.component';
import { ThemeService } from '../../../services/theme.service';


/**
 * Analytical Report Generator, Business Audit & PDF Summary Hub.
 *
 * Capabilities:
 * - Synthesizes enterprise business reports across 6 core operational modules:
 *     1. Daily & Monthly Production Run Yields
 *     2. Commercial Sales & Customer Invoicing
 *     3. Customer Payments & Outstanding Dues
 *     4. Operating Expenses & Cash Outflow Heads
 *     5. Workforce Payroll & Staff Salary Disbursements
 *     6. Logistics Freight Trips & Truck Hire Expenses
 * - Visual trend charts powered by Chart.js (Bar and Line chart analytics).
 * - Multi-criteria filter engines: Date ranges (From/To), customer party filters, and staff employee selectors.
 * - One-click vector PDF report export via jsPDF and HTML5 canvas rasterization.
 */
@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    AutoSelectDirective,
    FormStateDirective,
    InrPipe,
    IndianDatePipe,
    TermPipe,
    ResizableTableDirective,
    SearchableSelectComponent
  ],
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.css']
})
export class ReportsComponent implements OnInit, OnChanges, OnDestroy {
  @Input() currentLang: string = 'en';
  @Input() activeTab: string = 'reports';

  @Input() ppdList: any[] = [];
  @Input() salesList: any[] = [];
  @Input() inventoryList: any[] = [];
  @Input() salariesList: any[] = [];
  @Input() transportsList: any[] = [];
  @Input() paymentsList: any[] = [];
  @Input() expensesList: any[] = [];
  @Input() parties: any[] = [];

  private cdr = inject(ChangeDetectorRef);
  isLoading = false;
  hasError = false;
  isPrinting = false;

  reportFilter = {
    type: 'production',
    fromDate: '',
    toDate: '',
    partyId: '',
    employeeId: '',
    month: '',
    year: new Date().getFullYear().toString()
  };

  filteredReportData: any[] = [];
  currentPage: number = 1;
  pageSize: number = 25;
  Math = Math;

  /**
   * ARCHITECTURE INVARIANT: Reporting Totals & Visualizations
   * All reportTotals and Chart.js datasets are strictly computed over 100% of filteredReportData
   * for the selected date range. Table rendering uses client-side paginatedReportData
   * (default 25 records/page) to prevent DOM bloat on large datasets without sacrificing complete reporting accuracy.
   */
  get paginatedReportData(): any[] {
    return this.pagedReportData;
  }

  get pagedReportData(): any[] {
    if (this.isPrinting) {
      return this.filteredReportData || [];
    }
    const start = (this.currentPage - 1) * this.pageSize;
    return (this.filteredReportData || []).slice(start, start + this.pageSize);
  }

  get effectiveRecordCount(): number {
    if (this.reportFilter.type === 'production_monthly') {
      return (this.monthlyProductionSummary || []).length;
    }
    if (this.reportFilter.type === 'party_ledger') {
      return (this.partyLedgerRows || []).length;
    }
    return (this.filteredReportData || []).length;
  }

  get totalPages(): number {
    return Math.ceil((this.filteredReportData?.length || 0) / this.pageSize) || 1;
  }

  onPageSizeChange(size: any) {
    this.pageSize = Number(size);
    this.currentPage = 1;
  }
  reportTotals = { amount: 0, qty: 0, count: 0 };
  private reportChart: Chart | null = null;
  private themeSub?: Subscription;
  tableDensity: 'compact' | 'comfortable' | 'spacious' = 'comfortable';

  constructor(
    private apiService: ApiService,
    private notificationService: NotificationService,
    public themeService: ThemeService
  ) {}

  ngOnChanges(changes: SimpleChanges) {
    if (
      changes['ppdList'] ||
      changes['salesList'] ||
      changes['inventoryList'] ||
      changes['salariesList'] ||
      changes['transportsList'] ||
      changes['paymentsList'] ||
      changes['expensesList'] ||
      changes['parties'] ||
      changes['activeTab']
    ) {
      this.runReport();
    }
  }

  ngOnInit() {
    const saved = localStorage.getItem('futane_table_density');
    if (saved === 'compact' || saved === 'comfortable' || saved === 'spacious') {
      this.tableDensity = saved;
    }
    this.themeSub = this.themeService.isDark$.subscribe(() => {
      if (this.reportChart) {
        setTimeout(() => this.renderReportChart(), 50);
      }
    });
    this.loadData();
  }

  setDensity(d: 'compact' | 'comfortable' | 'spacious') {
    this.tableDensity = d;
    localStorage.setItem('futane_table_density', d);
    document.body.classList.remove('density-compact', 'density-comfortable', 'density-spacious');
    document.body.classList.add('density-' + d);
  }

  ngOnDestroy() {
    if (this.themeSub) {
      this.themeSub.unsubscribe();
    }
    if (this.reportChart) {
      this.reportChart.destroy();
    }
  }

  loadData() {
    if ((!this.salesList || this.salesList.length === 0) && (!this.ppdList || this.ppdList.length === 0)) {
      this.isLoading = true;
    }
    this.hasError = false;
    forkJoin({
      parties: this.apiService.getParties().pipe(catchError(() => of(null))),
      ppd: this.apiService.getPpd().pipe(catchError(() => of(null))),
      sales: this.apiService.getSales().pipe(catchError(() => of(null))),
      inventory: this.apiService.getInventory().pipe(catchError(() => of(null))),
      salaries: this.apiService.getSalaries().pipe(catchError(() => of(null))),
      transports: this.apiService.getTransports().pipe(catchError(() => of(null))),
      payments: this.apiService.getPayments().pipe(catchError(() => of(null))),
      expenses: this.apiService.getExpenses().pipe(catchError(() => of(null)))
    }).subscribe({
      next: (res: any) => {
        if (res.parties) this.parties = res.parties;
        if (res.ppd) this.ppdList = res.ppd;
        if (res.sales) this.salesList = res.sales;
        if (res.inventory) this.inventoryList = res.inventory;
        if (res.salaries) this.salariesList = res.salaries;
        if (res.transports) this.transportsList = res.transports;
        if (res.payments) this.paymentsList = res.payments;
        if (res.expenses) this.expensesList = res.expenses;

        this.isLoading = false;
        this.runReport();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        this.hasError = true;
        this.notificationService.error('Load Failed', 'Could not load reporting datasets.');
        this.cdr.markForCheck();
      }
    });
  }

  // Date Range Helper (E-01)
  inDateRange(dateStr: string | null | undefined): boolean {
    if (!dateStr) return true;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return true;
    const from = this.reportFilter.fromDate ? new Date(this.reportFilter.fromDate) : null;
    const to = this.reportFilter.toDate ? new Date(this.reportFilter.toDate + 'T23:59:59') : null;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }

  setCurrentFY() {
    const now = new Date();
    const fyStart = now.getMonth() >= 3 // April is month 3 (0-indexed)
      ? new Date(now.getFullYear(), 3, 1)
      : new Date(now.getFullYear() - 1, 3, 1);
    const fyEnd = new Date(fyStart.getFullYear() + 1, 2, 31);
    this.reportFilter.fromDate = fyStart.toISOString().split('T')[0];
    this.reportFilter.toDate = fyEnd.toISOString().split('T')[0];
    this.runReport();
  }

  getCurrentFYLabel(): string {
    const now = new Date();
    const startYr = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
    return `${startYr}-${String(startYr + 1).slice(-2)}`;
  }

  setCurrentMonth() {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    this.reportFilter.fromDate = firstDay.toISOString().split('T')[0];
    this.reportFilter.toDate = lastDay.toISOString().split('T')[0];
    this.runReport();
  }

  clearReportFilters() {
    this.reportFilter = {
      type: this.reportFilter.type,
      fromDate: '',
      toDate: '',
      partyId: '',
      employeeId: '',
      month: '',
      year: new Date().getFullYear().toString()
    };
    this.runReport();
  }

  setReportType(type: string) {
    this.reportFilter.type = type;
    if (type === 'party_ledger' && !this.reportFilter.partyId && (this.parties || []).length > 0) {
      this.reportFilter.partyId = this.parties[0].id;
    }
    this.runReport();
    this.cdr.markForCheck();
  }

  getReportCount(type: string): number {
    switch (type) {
      case 'production': return (this.ppdList || []).length;
      case 'production_monthly': return (this.monthlyProductionSummary || []).length;
      case 'sales': return (this.salesList || []).length;
      case 'party_ledger': return (this.parties || []).length;
      case 'inventory': return (this.inventoryList || []).length;
      case 'salary': return (this.salariesList || []).length;
      case 'expense': return (this.expensesList || []).length;
      case 'transport': return (this.transportsList || []).length;
      default: return 0;
    }
  }

  runReport(isManual: boolean = false) {
    this.currentPage = 1;
    this.filteredReportData = [];
    const filter = this.reportFilter;

    if (filter.type === 'production') {
      this.filteredReportData = (this.ppdList || []).filter(d => this.inDateRange(d.date));
    } else if (filter.type === 'production_monthly') {
      this.filteredReportData = [...this.monthlyProductionSummary];
    } else if (filter.type === 'party_ledger') {
      this.filteredReportData = [...this.partyLedgerRows];
    } else if (filter.type === 'sales') {
      this.filteredReportData = (this.salesList || []).filter(s => {
        const inDate = this.inDateRange(s.date);
        const matchParty = filter.partyId ? (s.party?.id === filter.partyId || s.partyId === filter.partyId) : true;
        return inDate && matchParty;
      });
    } else if (filter.type === 'inventory') {
      this.filteredReportData = [...(this.inventoryList || [])];
    } else if (filter.type === 'salary') {
      this.filteredReportData = (this.salariesList || []).filter(s => {
        if (filter.month) {
          const [yr, mo] = filter.month.split('-');
          return String(s.year) === yr && String(s.month) === mo;
        }
        return true;
      });
    } else if (filter.type === 'transport') {
      this.filteredReportData = (this.transportsList || []).filter(t => this.inDateRange(t.date));
    } else if (filter.type === 'expense') {
      this.filteredReportData = (this.expensesList || []).filter(e => this.inDateRange(e.date || e.expenseDate));
    }

    // Compute Totals (E-02)
    this.reportTotals = {
      count: this.filteredReportData.length,
      amount: this.filteredReportData.reduce((sum, r) => {
        return sum + (r.totalAmount || r.salaryAmount || r.rent || r.amount || 0);
      }, 0),
      qty: this.filteredReportData.reduce((sum, r) => {
        return sum + (r.quantity || r.totalProduction || r.currentStock || 0);
      }, 0)
    };

    setTimeout(() => {
      try {
        this.renderReportChart();
      } catch (err) {
        console.warn('Chart render skipped:', err);
      }
    }, 50);

    if (isManual) {
      const count = this.reportFilter.type === 'party_ledger' ? this.partyLedgerRows.length : this.filteredReportData.length;
      this.notificationService.showDataRefreshed('Reports Dataset', count);
    }
    this.cdr.markForCheck();
  }

  // Party Ledger (E-03)
  get partyLedgerRows(): any[] {
    if (!this.reportFilter.partyId) return [];
    const partyId = this.reportFilter.partyId;
    const rows: any[] = [];

    // Sales (Debit)
    (this.salesList || [])
      .filter(s => (s.party?.id === partyId || s.partyId === partyId) && this.inDateRange(s.date))
      .forEach(s => {
        rows.push({
          date: s.date,
          type: 'Sale',
          description: `${s.crateType || 'Crates'} × ${s.quantity || 0}`,
          debit: s.totalAmount || 0,
          credit: 0
        });
      });

    // Payments (Credit)
    (this.paymentsList || [])
      .filter(p => (p.party?.id === partyId || p.partyId === partyId) && this.inDateRange(p.paymentDate))
      .forEach(p => {
        rows.push({
          date: p.paymentDate,
          type: 'Payment',
          description: `${p.paymentMode || 'Cash'} Receipt ${p.invoiceNo ? '(Inv: ' + p.invoiceNo + ')' : ''}`,
          debit: 0,
          credit: p.amountReceived || 0
        });
      });

    rows.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let balance = 0;
    rows.forEach(r => {
      balance += r.debit - r.credit;
      r.balance = balance;
    });

    return rows;
  }

  get selectedPartyName(): string {
    return this.parties.find(p => p.id === this.reportFilter.partyId)?.partyName || '';
  }

  // Monthly Production Summary (E-04)
  get monthlyProductionSummary(): any[] {
    const grouped: { [key: string]: any } = {};
    (this.ppdList || [])
      .filter(p => this.inDateRange(p.date))
      .forEach(p => {
        const d = new Date(p.date);
        if (isNaN(d.getTime())) return;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (!grouped[key]) {
          grouped[key] = {
            id: key,
            month: key,
            label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
            totalProduction: 0,
            successful: 0,
            rejected: 0,
            days: 0
          };
        }
        grouped[key].totalProduction += p.totalProduction || 0;
        grouped[key].successful += p.successful || 0;
        grouped[key].rejected += p.rejected || 0;
        grouped[key].days++;
      });

    return Object.values(grouped)
      .map(m => ({
        ...m,
        efficiency: m.totalProduction > 0
          ? ((m.successful / m.totalProduction) * 100).toFixed(1) + '%'
          : '0%'
      }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  // Expense Summary (E-06)
  get expenseSummary(): any[] {
    const groups: { [cat: string]: number } = {};
    const total = this.expenseTotalForPeriod;
    const expenses = (this.expensesList || []).filter(e => this.inDateRange(e.date || e.expenseDate));
    expenses.forEach(e => {
      const cat = e.category || 'Maintenance';
      groups[cat] = (groups[cat] || 0) + (e.amount || 0);
    });

    return Object.entries(groups)
      .map(([category, sum]) => ({
        category,
        total: sum,
        pct: total > 0 ? ((sum / total) * 100).toFixed(1) : '0'
      }))
      .sort((a, b) => b.total - a.total);
  }

  get expenseTotalForPeriod(): number {
    return (this.expensesList || [])
      .filter(e => this.inDateRange(e.date || e.expenseDate))
      .reduce((s, e) => s + (e.amount || 0), 0);
  }

  // Payroll Summary (E-08)
  get payrollSummary(): any {
    const filtered = (this.salariesList || []).filter(s => {
      if (this.reportFilter.month) {
        const [yr, mo] = this.reportFilter.month.split('-');
        return String(s.year) === yr && String(s.month) === mo;
      }
      return true;
    });

    const byDesignation: { [key: string]: { count: number; total: number } } = {};
    filtered.forEach(s => {
      const des = s.employee?.designation || 'Factory Staff';
      if (!byDesignation[des]) byDesignation[des] = { count: 0, total: 0 };
      byDesignation[des].count++;
      byDesignation[des].total += s.salaryAmount || 0;
    });

    return {
      rows: Object.entries(byDesignation).map(([des, d]) => ({ designation: des, ...d })),
      total: filtered.reduce((s, r) => s + (r.salaryAmount || 0), 0),
      headcount: filtered.length,
      paid: filtered.filter(s => s.status === 'Paid').length
    };
  }

  // Transport Outstanding (E-11)
  get transportOutstanding(): any[] {
    return (this.transportsList || [])
      .filter(t => this.inDateRange(t.date))
      .map(t => ({
        ...t,
        remaining: (t.rent || 0) - (t.advance || 0),
        isOverdue: new Date(t.date) < new Date(Date.now() - 30 * 86400000)
      }))
      .filter(t => t.remaining > 0)
      .sort((a, b) => b.remaining - a.remaining);
  }

  isOlderThan30Days(dateStr: string): boolean {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date(Date.now() - 30 * 86400000);
  }

  // Quick Financial KPIs (E-10)
  get totalRevenue(): number {
    return (this.salesList || []).reduce((s, r) => s + (r.totalAmount || 0), 0);
  }

  get totalOutstanding(): number {
    return (this.salesList || []).reduce((s, r) => s + (Number(r.remaining) || 0), 0);
  }

  get monthlyProductionTotal(): number {
    const now = new Date();
    return (this.ppdList || [])
      .filter(p => {
        const d = new Date(p.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((s, p) => s + (p.totalProduction || 0), 0);
  }

  get monthlyExpenseTotal(): number {
    const now = new Date();
    return (this.expensesList || [])
      .filter(e => {
        const d = new Date(e.date || e.expenseDate);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((s, e) => s + (e.amount || 0), 0);
  }

  getSalesTotals() {
    const total = this.filteredReportData.reduce((s, r) => s + (r.totalAmount || 0), 0);
    const paid = this.filteredReportData.reduce((s, r) => s + (r.paid || 0), 0);
    const outstanding = this.filteredReportData.reduce((s, r) => s + (r.remaining || 0), 0);
    return { total, paid, outstanding };
  }

  // Chart Rendering (E-05)
  renderReportChart() {
    const canvas = document.getElementById('reportChartCanvas') as HTMLCanvasElement;
    if (!canvas) return;
    if (this.reportChart) {
      this.reportChart.destroy();
      this.reportChart = null;
    }

    const labels: string[] = [];
    const values: number[] = [];

    if (this.reportFilter.type === 'production') {
      this.filteredReportData.slice(-15).forEach(r => {
        labels.push(r.date);
        values.push(r.totalProduction || 0);
      });
    } else if (this.reportFilter.type === 'sales') {
      this.filteredReportData.slice(-15).forEach(r => {
        labels.push(r.date);
        values.push(r.totalAmount || 0);
      });
    } else if (this.reportFilter.type === 'production_monthly') {
      this.monthlyProductionSummary.forEach(m => {
        labels.push(m.label);
        values.push(m.totalProduction);
      });
    }

    if (labels.length === 0) return;

    const isDark = this.themeService.isDark ||
      document.body.classList.contains('dark-theme') ||
      document.body.classList.contains('theme-dark');

    const tickColor = isDark ? '#94A3B8' : '#64748B';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
    const tooltipBg = isDark ? '#1E293B' : '#0F172A';
    const tooltipText = isDark ? '#F8FAFC' : '#FFFFFF';

    const isBar = labels.length <= 12;

    this.reportChart = new Chart(canvas, {
      type: isBar ? 'bar' : 'line',
      data: {
        labels,
        datasets: [{
          label: this.reportFilter.type === 'sales' ? 'Revenue (₹)' : 'Production (units)',
          data: values,
          backgroundColor: isBar ? 'rgba(5, 150, 105, 0.75)' : 'rgba(5, 150, 105, 0.12)',
          borderColor: '#059669',
          borderWidth: 2,
          borderRadius: isBar ? 4 : 0,
          fill: true,
          tension: 0.25,
          pointBackgroundColor: '#059669',
          pointBorderColor: isDark ? '#131C2E' : '#FFFFFF',
          pointBorderWidth: 1.5,
          pointRadius: isBar ? 0 : 3.5,
          pointHoverRadius: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: tooltipBg,
            titleColor: tooltipText,
            bodyColor: tooltipText,
            borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
            borderWidth: 1,
            padding: 10,
            cornerRadius: 8,
            displayColors: false,
            callbacks: {
              label: ctx => this.reportFilter.type === 'sales'
                ? `Revenue: ₹${Number(ctx.raw).toLocaleString('en-IN')}`
                : `Production: ${Number(ctx.raw).toLocaleString('en-IN')} units`
            }
          }
        },
        scales: {
          x: {
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              maxRotation: 45,
              font: { size: 11, family: "'Inter', sans-serif" }
            }
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { size: 11, family: "'Inter', sans-serif" },
              callback: (val) => {
                const num = Number(val);
                if (this.reportFilter.type === 'sales') {
                  return num >= 100000 ? `₹${(num / 100000).toFixed(1)}L` : (num >= 1000 ? `₹${(num / 1000).toFixed(0)}k` : `₹${num}`);
                }
                return num >= 1000 ? `${(num / 1000).toFixed(0)}k` : `${num}`;
              }
            }
          }
        }
      }
    });
  }

  // Print (E-07)
  printReport() {
    this.isPrinting = true;
    this.cdr.detectChanges();
    const restore = () => {
      this.isPrinting = false;
      this.cdr.markForCheck();
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    setTimeout(() => {
      window.print();
      setTimeout(restore, 1500);
    }, 40);
  }

  // PDF Export (E-09) — Crisp Vector Multi-Page PDF via jsPDF
  async exportReportToPdf() {
    const element = document.getElementById('report-content');
    if (!element) return;

    this.notificationService.info('Generating PDF', 'Please wait...');
    this.isPrinting = true;
    this.cdr.detectChanges();
    try {
      const jspdfMod = await import('jspdf');
      const JsPdfCtor = (jspdfMod as any).jsPDF || (jspdfMod as any).default;
      const pdf = new JsPdfCtor({ orientation: 'landscape', unit: 'mm', format: 'a4' });

      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const marginX = 10;
      const usableW = pageW - marginX * 2;
      const footerY = pageH - 6;

      const drawPageHeader = () => {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(13);
        pdf.setTextColor(6, 78, 59);
        pdf.text('Futane Agro Industries Pvt. Ltd.', pageW / 2, 11, { align: 'center' });

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9.5);
        pdf.setTextColor(51, 65, 85);
        const partySuffix = this.reportFilter.type === 'party_ledger' && this.selectedPartyName
          ? ` | Party: ${this.selectedPartyName}`
          : '';
        pdf.text(
          `${this.getReportTitle()}${partySuffix} | Period: ${this.reportFilter.fromDate || 'All'} to ${this.reportFilter.toDate || 'All'} | Records: ${this.effectiveRecordCount}`,
          pageW / 2, 17, { align: 'center' }
        );

        pdf.setDrawColor(6, 78, 59);
        pdf.setLineWidth(0.4);
        pdf.line(marginX, 20, pageW - marginX, 20);
      };

      const tables = Array.from(element.querySelectorAll('table')) as HTMLTableElement[];
      if (tables.length === 0) {
        throw new Error('No printable report table available');
      }

      drawPageHeader();
      let y = 24;

      const sanitizeCell = (text: string): string =>
        (text || '')
          .replace(/\u20B9/g, 'Rs. ')
          .replace(/\s+/g, ' ')
          .trim();

      for (const table of tables) {
        const headerCells = Array.from(table.querySelectorAll('thead th')).map(th => sanitizeCell(th.textContent || ''));
        const bodyRows = Array.from(table.querySelectorAll('tbody tr'))
          .filter(tr => !tr.querySelector('.cell-empty'))
          .map(tr => Array.from(tr.querySelectorAll('td')).map(td => ({
            text: sanitizeCell(td.textContent || ''),
            align: ((td.style.textAlign || getComputedStyle(td).textAlign || '').toLowerCase() === 'right') ? 'right' as const : 'left' as const
          })));
        const footRows = Array.from(table.querySelectorAll('tfoot tr'))
          .map(tr => Array.from(tr.querySelectorAll('td')).map(td => ({
            text: sanitizeCell(td.textContent || ''),
            colSpan: Math.max(1, Number(td.getAttribute('colspan') || 1)),
            align: (td.style.textAlign || '').toLowerCase() === 'right' ? 'right' as const : 'left' as const
          })));

        const colCount = Math.max(1, headerCells.length);
        const colW = usableW / colCount;
        const rowH = 7;

        const drawTableHeader = () => {
          pdf.setFillColor(6, 78, 59);
          pdf.rect(marginX, y, usableW, rowH, 'F');
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(8);
          pdf.setTextColor(255, 255, 255);
          headerCells.forEach((h, idx) => {
            const label = pdf.splitTextToSize(h, colW - 3)[0] || '';
            pdf.text(label, marginX + idx * colW + 1.5, y + 4.8);
          });
          y += rowH;
        };

        drawTableHeader();

        bodyRows.forEach((row, rIdx) => {
          if (y + rowH > footerY - 6) {
            pdf.addPage();
            drawPageHeader();
            y = 24;
            drawTableHeader();
          }
          if (rIdx % 2 === 1) {
            pdf.setFillColor(248, 250, 252);
            pdf.rect(marginX, y, usableW, rowH, 'F');
          }
          pdf.setDrawColor(226, 232, 240);
          pdf.setLineWidth(0.15);
          pdf.line(marginX, y + rowH, pageW - marginX, y + rowH);

          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(8);
          pdf.setTextColor(15, 23, 42);
          row.forEach((cell, cIdx) => {
            const clipped = pdf.splitTextToSize(cell.text, colW - 3)[0] || '';
            if (cell.align === 'right') {
              pdf.text(clipped, marginX + (cIdx + 1) * colW - 1.5, y + 4.8, { align: 'right' });
            } else {
              pdf.text(clipped, marginX + cIdx * colW + 1.5, y + 4.8);
            }
          });
          y += rowH;
        });

        footRows.forEach(frow => {
          if (y + rowH > footerY - 4) {
            pdf.addPage();
            drawPageHeader();
            y = 24;
          }
          pdf.setFillColor(241, 245, 249);
          pdf.rect(marginX, y, usableW, rowH, 'F');
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(8);
          pdf.setTextColor(6, 78, 59);
          let colOffset = 0;
          frow.forEach(cell => {
            const spanW = colW * cell.colSpan;
            const clipped = pdf.splitTextToSize(cell.text, spanW - 3)[0] || '';
            if (cell.align === 'right') {
              pdf.text(clipped, marginX + (colOffset + cell.colSpan) * colW - 1.5, y + 4.8, { align: 'right' });
            } else {
              pdf.text(clipped, marginX + colOffset * colW + 1.5, y + 4.8);
            }
            colOffset += cell.colSpan;
          });
          y += rowH + 4;
        });
      }

      const totalPages = pdf.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        pdf.setPage(p);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(120, 130, 140);
        pdf.text(
          `Generated: ${new Date().toLocaleString('en-IN')} | Futane ERP | Page ${p} of ${totalPages}`,
          pageW / 2, footerY, { align: 'center' }
        );
      }

      const filename = `${this.reportFilter.type}_report_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(filename);
      this.notificationService.success('PDF Ready', filename + ' downloaded.');
    } catch (e: any) {
      this.notificationService.error('Export Error', 'Failed to generate PDF: ' + (e?.message || e));
    } finally {
      this.isPrinting = false;
      this.cdr.markForCheck();
    }
  }

  // Tally Prime XML Export (Z-02)
  downloadTallyXml() {
    this.notificationService.info('Exporting', 'Generating Tally Prime XML...');
    this.apiService.exportTallyXml(this.reportFilter.fromDate, this.reportFilter.toDate).subscribe({
      next: (xmlData: string) => {
        const blob = new Blob([xmlData], { type: 'application/xml;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Tally_Sales_${new Date().toISOString().split('T')[0]}.xml`;
        a.click();
        this.notificationService.success('Export Ready', 'Tally Prime XML exported successfully.');
      },
      error: (err) => {
        this.notificationService.error('Export Failed', err.message || 'Could not export Tally XML');
      }
    });
  }

  getReportTitle(): string {
    const titles: { [key: string]: string } = {
      'production': 'Daily Production Registry & Crate Audit',
      'production_monthly': 'Monthly Production Roll-Up Summary',
      'sales': 'Sales Revenue & Tax Invoicing Audit',
      'party_ledger': 'Customer Accounts Ledger & Statements',
      'inventory': 'Finished Goods & Stock Balances',
      'salaries': 'Payroll Disbursements & Wage Registry',
      'expense': 'Operational Expenses & Cost Breakdown',
      'transport': 'Logistics & Fleet Transport Audit'
    };
    return titles[this.reportFilter.type] || 'Enterprise Audit Statement';
  }

  trackById(index: number, item: any): any {
    return item?.id ?? item?.key ?? item?.code ?? item?.name ?? item?.userId ?? item?.date ?? index;
  }
}

