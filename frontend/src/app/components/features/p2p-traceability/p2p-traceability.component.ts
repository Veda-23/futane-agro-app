import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../api.service';
import { TranslatePipe } from '../../../translate.service';
import { QrCodeComponent } from '../../shared/qr-code/qr-code.component';
import { QrScannerModalComponent } from '../../shared/qr-scanner-modal/qr-scanner-modal.component';

@Component({
  selector: 'app-p2p-traceability',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, QrCodeComponent, QrScannerModalComponent],
  templateUrl: './p2p-traceability.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class P2pTraceabilityComponent implements OnInit {
  activeSubTab: 'overview' | 'po' | 'grn' | 'bills' | 'lots' | 'trace' | 'cleanup' = 'overview';

  p2pEnabled = false;
  traceEnabled = false;
  loading = false;
  errorMessage = '';
  successMessage = '';

  dashboard: any = null;
  suggestedPos: any[] = [];
  pos: any[] = [];
  grns: any[] = [];
  bills: any[] = [];
  lots: any[] = [];
  vendors: any[] = [];
  dataQuality: any = null;
  traceResult: any = null;

  // Scanner & QR label modal state
  showScanner = false;
  selectedQrLabel: { code: string; title: string; subtitle: string } | null = null;
  private wedgeBuffer = '';
  private wedgeTimer: any = null;

  // Quick GRN Gate Mobile Form
  grnForm = {
    vendorId: '',
    poId: '',
    withoutPo: false,
    vehicleNo: '',
    driverName: '',
    supplierChallanNo: '',
    weighbridgeWeightKg: 0,
    materialName: 'Virgin HDPE',
    receivedQty: 0,
    acceptedQty: 0,
    rejectedQty: 0,
    unitRate: 0,
    rejectionReason: ''
  };

  // Quick PO Form
  poForm = {
    vendorId: '',
    materialName: 'Virgin HDPE',
    orderedQty: 0,
    rate: 0,
    notes: ''
  };

  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.checkFlagsAndLoad();
  }

  /** Supports handheld USB/Bluetooth keyboard-wedge barcode/QR scanners. */
  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const tag = (event.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (event.key === 'Enter' && this.wedgeBuffer.length >= 4) {
      this.handleScannedCode(this.wedgeBuffer.trim());
      this.wedgeBuffer = '';
      return;
    }
    if (event.key.length === 1) {
      this.wedgeBuffer += event.key;
      clearTimeout(this.wedgeTimer);
      this.wedgeTimer = setTimeout(() => (this.wedgeBuffer = ''), 120);
    }
  }

  checkFlagsAndLoad(): void {
    this.loading = true;
    this.api.getAdminFeatureFlags().subscribe({
      next: (flags: any[]) => {
        const map = new Map((flags || []).map(f => [f.moduleKey, !!f.enabled]));
        this.p2pEnabled = !!map.get('p2p_procurement_enabled');
        this.traceEnabled = !!map.get('traceability_lots_enabled');
        this.loading = false;
        if (this.p2pEnabled || this.traceEnabled) {
          this.loadActiveData();
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  setTab(tab: typeof this.activeSubTab): void {
    this.activeSubTab = tab;
    this.errorMessage = '';
    this.successMessage = '';
    this.loadActiveData();
  }

  loadActiveData(): void {
    if (this.p2pEnabled) {
      this.api.getVendors().subscribe({ next: v => { this.vendors = v || []; this.cdr.markForCheck(); } });
      if (this.activeSubTab === 'overview') {
        this.api.getP2pDashboard().subscribe({ next: d => { this.dashboard = d; this.cdr.markForCheck(); } });
        this.api.getP2pSuggestedPos().subscribe({ next: s => { this.suggestedPos = s || []; this.cdr.markForCheck(); } });
      } else if (this.activeSubTab === 'po') {
        this.api.getPurchaseOrders().subscribe({ next: p => { this.pos = p || []; this.cdr.markForCheck(); } });
      } else if (this.activeSubTab === 'grn') {
        this.api.getGrns().subscribe({ next: g => { this.grns = g || []; this.cdr.markForCheck(); } });
      } else if (this.activeSubTab === 'bills') {
        this.api.getVendorBills().subscribe({ next: b => { this.bills = b || []; this.cdr.markForCheck(); } });
      }
    }
    if (this.traceEnabled && (this.activeSubTab === 'lots' || this.activeSubTab === 'trace')) {
      this.api.getRawMaterialLots().subscribe({ next: l => { this.lots = l || []; this.cdr.markForCheck(); } });
    }
    if (this.activeSubTab === 'cleanup') {
      this.api.getVendorDataQuality().subscribe({ next: dq => { this.dataQuality = dq; this.cdr.markForCheck(); } });
    }
  }

  submitPo(): void {
    const payload = {
      vendor: { id: this.poForm.vendorId },
      notes: this.poForm.notes,
      lines: [{ materialName: this.poForm.materialName, orderedQty: this.poForm.orderedQty, unit: 'kg', rate: this.poForm.rate }]
    };
    this.api.createPurchaseOrder(payload).subscribe({
      next: res => {
        this.successMessage = `PO ${res.poNumber} created.`;
        this.loadActiveData();
        this.cdr.markForCheck();
      },
      error: err => {
        this.errorMessage = err?.error?.message || 'Failed to create PO';
        this.cdr.markForCheck();
      }
    });
  }

  submitGrn(): void {
    const payload = {
      vendor: { id: this.grnForm.vendorId },
      poId: this.grnForm.withoutPo ? null : (this.grnForm.poId || null),
      withoutPo: this.grnForm.withoutPo,
      vehicleNo: this.grnForm.vehicleNo,
      driverName: this.grnForm.driverName,
      supplierChallanNo: this.grnForm.supplierChallanNo,
      weighbridgeWeightKg: this.grnForm.weighbridgeWeightKg,
      lines: [{
        materialName: this.grnForm.materialName,
        receivedQty: this.grnForm.receivedQty,
        acceptedQty: this.grnForm.acceptedQty,
        rejectedQty: this.grnForm.rejectedQty,
        unitRate: this.grnForm.unitRate,
        rejectionReason: this.grnForm.rejectionReason
      }]
    };
    this.api.createGrn(payload).subscribe({
      next: res => {
        this.successMessage = `GRN ${res.grnNumber} posted (Accepted qty added to stock).`;
        this.loadActiveData();
        this.cdr.markForCheck();
      },
      error: err => {
        this.errorMessage = err?.error?.message || 'Failed to post GRN';
        this.cdr.markForCheck();
      }
    });
  }

  runForwardTrace(lotId: string): void {
    this.api.getForwardTrace(lotId).subscribe({
      next: res => { this.traceResult = res; this.cdr.markForCheck(); },
      error: err => { this.errorMessage = err?.error?.message || 'Trace failed'; this.cdr.markForCheck(); }
    });
  }

  runGstHashBackfill(): void {
    this.api.backfillVendorGstHashes().subscribe({
      next: res => {
        this.successMessage = `Backfilled GST blind-index hashes for ${res.updatedCount} vendors.`;
        this.loadActiveData();
        this.cdr.markForCheck();
      }
    });
  }

  handleScannedCode(code: string): void {
    this.showScanner = false;
    const matchedLot = this.lots.find(l => l.lotNumber === code || l.id === code);
    if (matchedLot) {
      this.activeSubTab = 'trace';
      this.runForwardTrace(matchedLot.id);
    } else {
      this.successMessage = `Scanned code: ${code}`;
    }
    this.cdr.markForCheck();
  }

  openQrLabel(code: string, title: string, subtitle: string): void {
    this.selectedQrLabel = { code, title, subtitle };
    this.cdr.markForCheck();
  }
}
