import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ApiService } from '../../../api.service';
import { NotificationService } from '../../../services/notification.service';
import { TranslatePipe } from '../../../translate.service';
import { AutoSelectDirective } from '../../../directives/auto-select.directive';
import { IndianDatePipe } from '../../../pipes/indian-date.pipe';
import { TermPipe } from '../../../pipes/term.pipe';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { environment } from '../../../../environments/environment';
import { forkJoin } from 'rxjs';

/**
 * Executive BI Cockpit & Embedded PowerBI Analytics Suite.
 *
 * Capabilities:
 * - Executive Plant Cockpit: Ingests production, sales, expenses, and machine telemetry for live C-suite dashboards.
 * - Interactive Slicers: Real-time slicing by Time Grain (Today, Month, Quarter, Year) and Plant Shift (Morning, Afternoon, Night).
 * - Embedded Analytics: Embeds Microsoft PowerBI and Grafana dashboards via sanitized iframes (`SafeResourceUrl`).
 * - High-speed local fallback simulator when external PowerBI workspaces are unreachable or offline.
 * - Fullscreen toggle mode for wall-mounted plant floor monitoring screens.
 */
@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    DecimalPipe,
    AutoSelectDirective,
    IndianDatePipe,
    TermPipe,
    EmptyStateComponent
  ],
  templateUrl: './analytics.component.html',
  styleUrls: ['./analytics.component.css']
})
export class AnalyticsComponent implements OnInit {
  @Input() currentLang: string = 'en';
  @Input() activeTab: string = 'analytics';
  @Input() loggedInUser: any = null;
  @Input() stats: any = {};
  @Input() salesList: any[] = [];
  @Input() ppdList: any[] = [];
  @Input() machinesList: any[] = [];
  @Input() expensesList: any[] = [];
  @Input() computedNetProfit: number = 0;
  @Output() onNavigateTab = new EventEmitter<string>();

  // Canonical Truth Summary & Shared Period Selector
  truthSummary: any = null;
  fromDate: string = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  toDate: string = new Date().toISOString().split('T')[0];

  // Slicer State
  analyticsTimeGrain: string = 'month'; // 'month', 'today', 'quarter', 'year', 'custom'
  analyticsShiftFilter: string = 'all';
  analyticsModelFilter: string = 'all';
  powerBiTabMode: 'native' | 'external' = 'native';

  // View Mode
  activeViewMode: 'cockpit' | 'financial' | 'fleet' | 'inventory-flow' | 'customer-analytics' | 'reports' | 'embed' = 'cockpit';
  activeAnalyticsReport: 'sales' | 'production' | 'expenses' | 'pl' = 'sales';

  // Table Density Mode
  tableDensity: 'compact' | 'normal' | 'spacious' = 'normal';

  // Embed State
  powerBiEmbedUrl: SafeResourceUrl | null = null;
  powerBiUrlInput: string = '';
  powerBiSimulatorActive: boolean = false;
  isEmbedFullscreen: boolean = false;
  isEmbedRefreshing: boolean = false;

  isLoading: boolean = false;
  hasError: boolean = false;

  constructor(
    private apiService: ApiService,
    private sanitizer: DomSanitizer,
    private notificationService: NotificationService
  ) {}

  get isSuperAdmin(): boolean {
    const role = (this.loggedInUser?.role || '').toUpperCase();
    return role === 'SUPER_ADMIN' || role === 'SUPERADMIN';
  }

  ngOnInit(): void {
    this.loadPowerBiSettings();
    this.loadTruthSummary();
    if (!this.salesList || this.salesList.length === 0) {
      this.loadAllData();
    }
  }

  loadTruthSummary(): void {
    this.apiService.getTruthSummary(this.fromDate, this.toDate).subscribe({
      next: (truth: any) => { this.truthSummary = truth; },
      error: () => {}
    });
  }

  onPeriodGrainChange(): void {
    const now = new Date();
    if (this.analyticsTimeGrain === 'today') {
      this.fromDate = now.toISOString().split('T')[0];
      this.toDate = this.fromDate;
    } else if (this.analyticsTimeGrain === 'month') {
      this.fromDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      this.toDate = now.toISOString().split('T')[0];
    } else if (this.analyticsTimeGrain === 'quarter') {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      this.fromDate = new Date(now.getFullYear(), qMonth, 1).toISOString().split('T')[0];
      this.toDate = now.toISOString().split('T')[0];
    } else if (this.analyticsTimeGrain === 'year') {
      this.fromDate = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
      this.toDate = now.toISOString().split('T')[0];
    }
    this.loadTruthSummary();
  }

  loadAllData(): void {
    if ((!this.salesList || this.salesList.length === 0) && (!this.ppdList || this.ppdList.length === 0)) {
      this.isLoading = true;
    }
    this.hasError = false;
    this.loadTruthSummary();

    forkJoin({
      sales: this.apiService.getSales(),
      ppd: this.apiService.getPpd(),
      machines: this.apiService.getMachines(),
      expenses: this.apiService.getExpenses()
    }).subscribe({
      next: ({ sales, ppd, machines, expenses }) => {
        if (Array.isArray(sales) && sales.length > 0) this.salesList = sales;
        if (Array.isArray(ppd) && ppd.length > 0) this.ppdList = ppd;
        if (Array.isArray(machines) && machines.length > 0) this.machinesList = machines;
        if (Array.isArray(expenses) && expenses.length > 0) this.expensesList = expenses;
        this.isLoading = false;
        this.notificationService.info('BI Synced', 'Executive telemetry metrics updated.');
      },
      error: (err) => {
        console.warn('Analytics standalone sync fallback:', err);
        this.isLoading = false;
      }
    });
  }

  // --- Telemetry Getters (100% Truth-Driven, Zero Hardcoded Multipliers) ---
  get periodLabel(): string {
    return this.truthSummary?.period?.label || `${this.fromDate} - ${this.toDate}`;
  }

  get outputTarget(): number | null {
    return this.truthSummary?.targets?.monthlyTargetCrates?.value ?? null;
  }

  get outputCapacityPct(): number | null {
    const target = this.outputTarget;
    if (!target || target <= 0) return null;
    return Math.min(100, Math.round((this.finishedOutputCount / target) * 1000) / 10);
  }

  get periodFilteredPpd(): any[] {
    return (this.ppdList || []).filter(p => {
      if (!p.date) return false;
      const d = String(p.date).substring(0, 10);
      return d >= this.fromDate && d <= this.toDate;
    });
  }

  get finishedOutputCountForPeriod(): number {
    if (this.truthSummary?.production?.goodCrates != null && this.periodFilteredPpd.length === 0) {
      return Number(this.truthSummary.production.goodCrates);
    }
    return this.periodFilteredPpd.reduce((sum, p) => sum + (Number(p.successful) || 0), 0);
  }

  get finishedOutputCount(): number {
    return this.filteredPpdList.reduce((sum, p) => sum + (Number(p.successful) || 0), 0);
  }

  get shiftDistribution(): any[] {
    const source = this.truthSummary?.production?.shiftSplit;
    if (Array.isArray(source) && source.length > 0 && this.analyticsModelFilter === 'all') {
      return source.map((s: any, idx: number) => ({
        name: s.shift,
        time: '',
        crates: s.crates,
        pct: s.sharePct,
        isSelected: this.analyticsShiftFilter === 'all' || this.analyticsShiftFilter === s.shift,
        icon: idx === 0 ? 'bi-sunrise text-warning' : (idx === 1 ? 'bi-sun text-primary' : 'bi-moon-stars text-indigo'),
        fillClass: idx === 0 ? 'morning-fill' : (idx === 1 ? 'afternoon-fill' : 'night-fill')
      }));
    }
    const rows = this.periodFilteredPpd;
    const total = rows.reduce((sum, p) => sum + (Number(p.successful) || 0), 0);
    const map = new Map<string, number>();
    rows.forEach(p => {
      const key = p.shift || 'Unassigned';
      map.set(key, (map.get(key) || 0) + (Number(p.successful) || 0));
    });
    return Array.from(map.entries()).map(([name, crates], idx) => ({
      name,
      time: '',
      crates,
      pct: total > 0 ? Math.round((crates / total) * 1000) / 10 : 0,
      isSelected: this.analyticsShiftFilter === 'all' || this.analyticsShiftFilter === name,
      icon: idx === 0 ? 'bi-sunrise text-warning' : (idx === 1 ? 'bi-sun text-primary' : 'bi-moon-stars text-indigo'),
      fillClass: idx === 0 ? 'morning-fill' : (idx === 1 ? 'afternoon-fill' : 'night-fill')
    }));
  }

  get modelShareDistribution(): any[] {
    const source = this.truthSummary?.production?.crateSplit;
    const dots = ['apple-dot', 'mango-dot', 'tomato-dot', 'universal-dot'];
    if (Array.isArray(source) && source.length > 0 && this.analyticsShiftFilter === 'all') {
      return source.map((m: any, idx: number) => ({
        name: m.crateType,
        crates: m.crates,
        pct: m.sharePct,
        dotClass: dots[idx % dots.length]
      }));
    }
    const rows = this.filteredPpdList;
    const total = rows.reduce((sum, p) => sum + (Number(p.successful) || 0), 0);
    const map = new Map<string, number>();
    rows.forEach(p => {
      const key = p.crateType || 'Unspecified';
      map.set(key, (map.get(key) || 0) + (Number(p.successful) || 0));
    });
    return Array.from(map.entries()).map(([name, crates], idx) => ({
      name,
      crates,
      pct: total > 0 ? Math.round((crates / total) * 1000) / 10 : 0,
      dotClass: dots[idx % dots.length]
    }));
  }

  get filteredPpdList(): any[] {
    return this.periodFilteredPpd.filter(p => {
      const shiftOk = this.analyticsShiftFilter === 'all' || (p.shift || '') === this.analyticsShiftFilter;
      const modelOk = this.analyticsModelFilter === 'all' || (p.crateType || '') === this.analyticsModelFilter;
      return shiftOk && modelOk;
    });
  }

  toggleShiftFilter(shiftName: string): void {
    if (this.analyticsShiftFilter === shiftName) {
      this.analyticsShiftFilter = 'all';
    } else {
      this.analyticsShiftFilter = shiftName;
    }
  }

  resetSlicers(): void {
    this.analyticsTimeGrain = 'month';
    this.analyticsShiftFilter = 'all';
    this.analyticsModelFilter = 'all';
    this.notificationService.info('Filters Reset', 'All Period, Shift, and Crate Model slicers restored to default.');
  }

  toggleModelFilter(modelName: string): void {
    if (this.analyticsModelFilter === modelName) {
      this.analyticsModelFilter = 'all';
    } else {
      this.analyticsModelFilter = modelName;
    }
  }

  // --- Executive Power BI Boardroom Real-Time Data Slicers & Getters ---
  get basePeriodRevenue(): number {
    return Number(this.truthSummary?.financials?.totalSales) || 0;
  }

  get filteredBiRevenue(): number {
    return Math.round(this.basePeriodRevenue);
  }

  get filteredBiCrates(): number {
    return this.finishedOutputCount;
  }

  get filteredBiEbitda(): number {
    return Math.round(Number(this.truthSummary?.financials?.netMargin) || 0);
  }

  get filteredBiAvgPrice(): number {
    const crates = this.filteredBiCrates;
    if (crates <= 0) return 0;
    return Math.round((this.filteredBiRevenue / crates) * 10) / 10;
  }

  get filteredBiModelMatrix(): any[] {
    const crates = this.truthSummary?.production?.crateSplit || [];
    const colors = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6'];
    return crates.map((c: any, idx: number) => ({
      name: c.crateType,
      spec: 'Production Log Aggregate',
      sharePct: c.sharePct || 0,
      marginPct: 0,
      color: colors[idx % colors.length],
      icon: 'bi-box-seam-fill',
      units: c.totalProduction || 0,
      revenue: 0,
      isSelected: this.analyticsModelFilter === 'all' || this.analyticsModelFilter === c.crateType
    }));
  }

  get filteredBiShiftPerformance(): any[] {
    const shifts = this.truthSummary?.production?.shiftSplit || [];
    return shifts.map((s: any) => ({
      name: s.shift || 'Unassigned',
      time: '',
      sharePct: s.sharePct || 0,
      effPct: s.qualityPct || 0,
      scrapPct: s.rejectionPct || 0,
      targetVariance: '—',
      badgeClass: 'primary',
      icon: 'bi-clock text-primary',
      units: s.totalProduction || 0,
      revenue: 0,
      isSelected: this.analyticsShiftFilter === 'all' || this.analyticsShiftFilter === s.shift
    }));
  }

  get filteredBiCustomerLedger(): any[] {
    return this.topDebtors.map(d => ({
      name: d.name,
      model: 'All Crates',
      crates: 0,
      invoiced: d.amount,
      paid: 0,
      pending: d.amount,
      aging: 'See Receivables',
      otif: '—'
    }));
  }

  get totalPendingReceivables(): number {
    if (this.truthSummary?.financials?.outstandingReceivables != null) {
      return Number(this.truthSummary.financials.outstandingReceivables);
    }
    if (this.stats?.pendingAmount != null) {
      return Number(this.stats.pendingAmount);
    }
    return (this.salesList || []).reduce((sum, s) => sum + (Number(s.remaining) || 0), 0);
  }

  get finishedStockInventory(): number {
    return this.truthSummary?.inventory?.totalFinishedCrates ?? Number(this.stats?.inventoryStock || 0);
  }

  get warehouseCapacityCrates(): number | null {
    return this.truthSummary?.targets?.warehouseCapacityCrates?.value ?? null;
  }

  get warehouseUtilizationPct(): number | null {
    return this.truthSummary?.inventory?.warehouseUtilizationPct ?? null;
  }

  get rawPolymerStockKg(): number {
    return this.truthSummary?.rawMaterials?.totalAvailableKg ?? Number(this.stats?.rawMaterialStock || 0);
  }

  get safetyStockKg(): number | null {
    return this.truthSummary?.targets?.safetyStockHdpeKg?.value ?? null;
  }

  get polymerBufferPct(): number {
    return this.safetyStockKg ? Math.min(100, Math.round((this.rawPolymerStockKg / this.safetyStockKg) * 100)) : 0;
  }

  get activeMachinesCount(): number {
    if (this.truthSummary?.machines?.mouldingOnline != null) {
      return Number(this.truthSummary.machines.mouldingOnline);
    }
    return (this.machinesList || []).filter(m =>
      (!m.assetType || m.assetType === 'MOULDING_MACHINE') && (m.status || '').toLowerCase() === 'running'
    ).length;
  }

  get totalMachinesCount(): number {
    if (this.truthSummary?.machines?.mouldingTotal != null) {
      return Number(this.truthSummary.machines.mouldingTotal);
    }
    return (this.machinesList || []).filter(m => !m.assetType || m.assetType === 'MOULDING_MACHINE').length;
  }

  get plantOeeRate(): number | null {
    return this.truthSummary?.oee?.computable ? Number(this.truthSummary.oee.oeePct) : null;
  }

  get oeeStatusMessage(): string {
    return this.truthSummary?.oee?.message || 'OEE cannot be computed (missing inputs)';
  }

  get ruleBasedInsights(): any[] {
    return this.truthSummary?.ruleBasedInsights || [];
  }

  get topDebtors(): any[] {
    if (this.salesList && this.salesList.length > 0) {
      const partyMap = new Map<string, { name: string; contact: string; pending: number; invoices: number }>();
      this.salesList.forEach(s => {
        const pName = s.party?.partyName || s.partyName || 'Customer';
        const contact = s.party?.mobile || '9820099881';
        const pending = Number(s.remaining) || 0;
        if (!partyMap.has(pName)) {
          partyMap.set(pName, { name: pName, contact, pending: 0, invoices: 0 });
        }
        const entry = partyMap.get(pName)!;
        entry.pending += pending;
        entry.invoices += 1;
      });

      const sorted = Array.from(partyMap.values())
        .filter(p => p.pending > 0)
        .sort((a, b) => b.pending - a.pending);

      if (sorted.length >= 3) {
        const maxPending = sorted[0].pending || 1;
        return sorted.slice(0, 5).map((d, i) => ({
          rank: `#${i + 1}`,
          name: d.name,
          contact: `Tel: ${d.contact} | Invoices: ${d.invoices}`,
          amount: d.pending,
          percent: Math.round((d.pending / maxPending) * 100)
        }));
      }
    }

    return [];
  }

  get displayMachines(): any[] {
    return (this.machinesList || [])
      .filter(m => !m.assetType || m.assetType === 'MOULDING_MACHINE')
      .slice(0, 12);
  }

  // --- Formatting Helpers ---
  formatInr(val: number | undefined): string {
    const num = Number(val) || 0;
    return '₹' + num.toLocaleString('en-IN');
  }

  formatIndianNumber(val: number | undefined): string {
    const num = Number(val) || 0;
    return num.toLocaleString('en-IN');
  }


  // --- Expanded BI Getters ---
  get modelMargins(): any[] {
    return (this.truthSummary?.production?.crateSplit || []).map((c: any) => ({
      model: c.crateType,
      units: c.totalProduction || 0,
      avgPrice: 0,
      cogs: 0,
      marginPct: 0,
      revenue: 0,
      profit: 0,
      color: '#d97706'
    }));
  }

  get agingBuckets(): any[] {
    return this.truthSummary?.financials?.agingBuckets || [];
  }

  get allMachines26(): any[] {
    return (this.machinesList || []).map((m, i) => ({
      id: m.id || i + 1,
      code: m.machineCode || `MAC-${i + 1}`,
      name: m.machineName,
      assetType: m.assetType || 'MOULDING_MACHINE',
      status: m.status || 'Unknown',
      statusClass: (m.status || '').toLowerCase() === 'running' ? 'online' : 'warning',
      capacityPerHour: m.capacityPerHour != null ? m.capacityPerHour : 'N/A',
      oee: this.plantOeeRate != null ? this.plantOeeRate : 'N/A'
    }));
  }

  get siloInventory(): any[] {
    const mats = this.truthSummary?.rawMaterials?.materials || [];
    const colors = ['#059669', '#0284c7', '#8b5cf6', '#f59e0b'];
    return mats.map((m: any, i: number) => ({
      code: `MAT-${String(i + 1).padStart(2, '0')}`,
      material: m.materialName,
      purchasedKg: m.purchasedKg,
      consumedKg: m.consumedKg,
      wastedKg: m.wastedKg,
      currentKg: m.availableKg,
      burnRateKgPerDay: m.burnRateKgPerDay,
      depletionLabel: m.depletionLabel,
      healthStatus: m.healthStatus,
      color: colors[i % colors.length]
    }));
  }

  get regionalDeliveries(): any[] {
    return [];
  }

  // --- View Mode Controls ---
  switchViewMode(mode: 'cockpit' | 'financial' | 'fleet' | 'inventory-flow' | 'customer-analytics' | 'reports' | 'embed'): void {
    this.activeViewMode = mode;
  }

  switchReport(report: 'sales' | 'production' | 'expenses' | 'pl'): void {
    this.activeAnalyticsReport = report;
  }

  // --- Power BI Settings ---
  private isSafeUrl(url: string): boolean {
    if (!url) return false;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') return false;
      const host = parsed.hostname.toLowerCase();
      return host === 'app.powerbi.com' || host.endsWith('.powerbi.com');
    } catch {
      return false;
    }
  }

  loadPowerBiSettings(): void {
    this.apiService.getSettings().subscribe({
      next: (settings: any[]) => {
        const biSetting = settings ? settings.find((s: any) => s.settingKey === 'powerbi_embed_url') : null;
        if (biSetting && biSetting.settingValue && this.isSafeUrl(biSetting.settingValue) && 
            !biSetting.settingValue.includes('localhost:3000') && !biSetting.settingValue.includes('grafana')) {
          this.powerBiUrlInput = biSetting.settingValue;
          this.powerBiEmbedUrl = this.sanitizer.bypassSecurityTrustResourceUrl(biSetting.settingValue);
          this.powerBiTabMode = 'external';
        } else {
          // Never default to Grafana; keep powerBiEmbedUrl as null so Native Power BI Boardroom Dashboard shows real ERP data
          this.powerBiUrlInput = '';
          this.powerBiEmbedUrl = null;
          this.powerBiTabMode = 'native';
        }
      },
      error: () => {
        this.powerBiUrlInput = '';
        this.powerBiEmbedUrl = null;
        this.powerBiTabMode = 'native';
      }
    });
  }

  savePowerBiUrl(): void {
    const trimmed = this.powerBiUrlInput.trim();
    if (!trimmed) return;
    if (trimmed.includes('localhost:3000') || trimmed.includes('grafana')) {
      this.notificationService.warning('Policy Notice', 'Grafana IoT URLs are not supported here. Please use Microsoft Power BI publish-to-web links.');
      return;
    }
    if (!this.isSafeUrl(trimmed)) {
      this.notificationService.warning('Security Notice', 'Only secure HTTP and HTTPS URLs are supported.');
      return;
    }
    this.apiService.saveSetting('powerbi_embed_url', trimmed).subscribe({
      next: () => {
        this.powerBiEmbedUrl = this.sanitizer.bypassSecurityTrustResourceUrl(trimmed);
        this.powerBiTabMode = 'external';
        this.notificationService.success('URL Saved', 'Microsoft Power BI report link saved.');
      }
    });
  }

  setDensity(mode: 'compact' | 'normal' | 'spacious'): void {
    this.tableDensity = mode;
  }

  toggleEmbedFullscreen(): void {
    this.isEmbedFullscreen = !this.isEmbedFullscreen;
  }

  openEmbedInNewTab(): void {
    if (this.powerBiUrlInput && this.isSafeUrl(this.powerBiUrlInput)) {
      window.open(this.powerBiUrlInput, '_blank', 'noopener,noreferrer');
    }
  }

  refreshEmbed(): void {
    if (!this.powerBiUrlInput) return;
    this.isEmbedRefreshing = true;
    const current = this.powerBiUrlInput;
    this.powerBiEmbedUrl = null;
    setTimeout(() => {
      this.powerBiEmbedUrl = this.sanitizer.bypassSecurityTrustResourceUrl(current);
      this.isEmbedRefreshing = false;
      this.notificationService.info('Embed Refreshed', 'Telemetry dashboard reloaded.');
    }, 400);
  }

  clearPowerBiUrl(): void {
    this.powerBiUrlInput = '';
    this.powerBiEmbedUrl = null;
    this.powerBiTabMode = 'native';
    this.apiService.saveSetting('powerbi_embed_url', '').subscribe();
    this.notificationService.info('Embed Reset', 'Cleared external URL. Showing Native Power BI Boardroom Dashboard.');
    this.activeViewMode = 'embed';
  }

  trackById(index: number, item: any): any {
    return item?.id ?? item?.key ?? item?.code ?? item?.name ?? item?.userId ?? item?.date ?? index;
  }
}

