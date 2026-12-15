import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../api.service';

@Component({
  selector: 'app-bi-analytics-v2',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bi-analytics-v2.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BiAnalyticsV2Component implements OnInit {
  persona: 'owner' | 'sales' | 'production' | 'inventory' | 'finance' | 'hr' | 'data-quality' = 'owner';
  fy = 'FY26-27';
  fiscalMonth: number | null = null;
  biEnabled = false;
  loading = false;
  error = '';

  data: any = null;
  drillDownRows: any[] | null = null;
  drillDownTitle = '';

  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.api.getAdminFeatureFlags().subscribe({
      next: (flags: any[]) => {
        const flag = (flags || []).find(f => f.moduleKey === 'bi_analytics_v2_enabled');
        this.biEnabled = !!flag?.enabled;
        if (this.biEnabled) this.loadPersona();
        this.cdr.markForCheck();
      },
      error: () => {
        this.biEnabled = false;
        this.cdr.markForCheck();
      }
    });
  }

  selectPersona(p: typeof this.persona): void {
    this.persona = p;
    this.drillDownRows = null;
    this.loadPersona();
  }

  loadPersona(): void {
    if (!this.biEnabled) return;
    this.loading = true;
    this.error = '';
    const params: any = { fy: this.fy };
    if (this.fiscalMonth) params.fiscalMonth = this.fiscalMonth;

    const obs =
      this.persona === 'owner' ? this.api.getBiOwnerDashboard(params) :
      this.persona === 'sales' ? this.api.getBiSalesCollections(params) :
      this.persona === 'production' ? this.api.getBiProduction(params) :
      this.persona === 'inventory' ? this.api.getBiInventory(params) :
      this.persona === 'finance' ? this.api.getBiFinance(params) :
      this.persona === 'hr' ? this.api.getBiHr() :
      this.api.getBiDataQuality();

    obs.subscribe({
      next: res => { this.data = res; this.loading = false; this.cdr.markForCheck(); },
      error: err => { this.error = err?.error?.message || 'Access denied or failed to load'; this.loading = false; this.cdr.markForCheck(); }
    });
  }

  openDrillDown(metricKey: string, title: string): void {
    this.drillDownTitle = title;
    this.api.getBiDrillDown(metricKey, { fy: this.fy }).subscribe({
      next: rows => { this.drillDownRows = rows || []; this.cdr.markForCheck(); },
      error: () => { this.drillDownRows = []; this.cdr.markForCheck(); }
    });
  }

  refreshNow(): void {
    this.api.refreshBiNow().subscribe({
      next: () => this.loadPersona(),
      error: err => { this.error = err?.error?.message || 'Rate limited'; this.cdr.markForCheck(); }
    });
  }

  formatShortInr(val: number): string {
    const n = Number(val) || 0;
    if (Math.abs(n) >= 10000000) return '₹' + (n / 10000000).toFixed(2) + 'Cr';
    if (Math.abs(n) >= 100000) return '₹' + (n / 100000).toFixed(2) + 'L';
    return '₹' + n.toLocaleString('en-IN');
  }

  /** TrackBy helper for drill-down rows to avoid full DOM re-creation. */
  trackByDrillRow(index: number, row: any): string | number {
    return row?.id ?? `${row?.date || row?.payment_date || ''}_${row?.party_name || row?.crate_type || index}`;
  }
}
