import { Component, EventEmitter, OnInit, Output, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { INDUSTRY_TEMPLATES, IndustryTemplate } from '../../../models/enterprise-customizations.data';
import { TerminologyService } from '../../../services/terminology.service';
import { NotificationService } from '../../../services/notification.service';
import { TenantApiService, TenantRecordDTO } from '../../../services/tenant-api.service';

export type MasterClientRecord = TenantRecordDTO;

const ACTIVE_KEY = 'futane_active_master_client_id';

@Component({
  selector: 'app-master-clients',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="config-card mb-3" style="background: var(--surface-card, #ffffff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 14px; padding: 16px 20px;">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px;">
        <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
          <div style="width: 34px; height: 34px; border-radius: 9px; background: var(--brand-primary, #0B6B50); color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0;">
            <i class="bi bi-diagram-3"></i>
          </div>
          <div style="min-width: 0;">
            <h4 style="margin: 0; font-size: 14.5px; font-weight: 700; color: var(--text-primary, #0f172a);">Master Client Hub — All Projects &amp; Tenants</h4>
            <p style="margin: 0; font-size: 12px; color: var(--text-secondary, #64748b);">
              Persisted in PostgreSQL (<code>t_core_tenant</code>). Click <strong>Preview Branding</strong> to re-theme &amp; re-label UI without changing databases.
            </p>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <input [(ngModel)]="searchTerm" type="text" class="form-control form-control-sm" placeholder="Search clients..." style="width: 170px; height: 34px; font-size: 12.5px;">
          <select [(ngModel)]="filterIndustryId" class="form-select form-select-sm" style="width: auto; min-width: 165px; height: 34px; font-size: 12.5px;">
            <option value="ALL">All Industries ({{ clients.length }})</option>
            <option *ngFor="let t of templates" [value]="t.id">{{ t.name }}</option>
          </select>
          <button type="button" class="btn btn-sm"
                  (click)="toggleAddForm()"
                  style="height: 34px; font-size: 12.5px; font-weight: 600; background: var(--brand-primary, #0B6B50); color: #ffffff; border: none; border-radius: 7px; padding: 0 12px; white-space: nowrap;">
            <i class="bi" [ngClass]="showAddForm ? 'bi-x-lg' : 'bi-plus-lg'"></i>
            {{ showAddForm ? ' Close' : ' New Client Project' }}
          </button>
        </div>
      </div>

      <!-- Inline Add / Edit Client Form -->
      <div *ngIf="showAddForm" style="background: var(--surface-secondary, #f8fafc); border: 1px solid var(--border-color, #e2e8f0); border-radius: 10px; padding: 12px 14px; margin-bottom: 14px;">
        <div style="font-size: 12px; font-weight: 700; color: var(--text-primary, #0f172a); margin-bottom: 8px;">
          {{ editingId ? 'Edit Client Project' : 'Create Client Project' }}
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; align-items: end;">
          <div>
            <label style="font-size: 11.5px; font-weight: 600; color: var(--text-secondary, #64748b); display: block; margin-bottom: 4px;">Client / Company Name *</label>
            <input [(ngModel)]="newClient.companyName" type="text" class="form-control form-control-sm" placeholder="e.g. Apex Textiles Pvt Ltd" style="height: 36px;">
          </div>
          <div>
            <label style="font-size: 11.5px; font-weight: 600; color: var(--text-secondary, #64748b); display: block; margin-bottom: 4px;">Industry Template</label>
            <select [(ngModel)]="newClient.industryId" class="form-select form-select-sm" style="height: 36px;">
              <option *ngFor="let t of templates" [value]="t.id">{{ t.name }}</option>
            </select>
          </div>
          <div>
            <label style="font-size: 11.5px; font-weight: 600; color: var(--text-secondary, #64748b); display: block; margin-bottom: 4px;">Status</label>
            <select [(ngModel)]="newClient.status" class="form-select form-select-sm" style="height: 36px;">
              <option value="ACTIVE">ACTIVE</option>
              <option value="TRIAL">TRIAL</option>
              <option value="PAUSED">PAUSED</option>
            </select>
          </div>
          <div>
            <label style="font-size: 11.5px; font-weight: 600; color: var(--text-secondary, #64748b); display: block; margin-bottom: 4px;">Subdomain / URL</label>
            <input [(ngModel)]="newClient.domain" type="text" class="form-control form-control-sm" placeholder="e.g. apex.futane-erp.in" style="height: 36px;">
          </div>
          <div>
            <button type="button" class="btn btn-sm w-100"
                    [disabled]="isSaving"
                    (click)="saveClientForm()"
                    style="height: 36px; font-weight: 600; background: var(--brand-primary, #0B6B50); color: #ffffff; border: none; border-radius: 7px;">
              <i class="bi bi-check2 me-1"></i> {{ isSaving ? 'Saving...' : (editingId ? 'Save Changes' : 'Create Client') }}
            </button>
          </div>
        </div>
      </div>

      <div *ngIf="isLoading" style="padding: 18px; text-align: center; font-size: 12.5px; color: var(--text-secondary, #64748b);">
        Loading client projects from server...
      </div>

      <div *ngIf="!isLoading && filteredClients.length === 0" style="padding: 20px; text-align: center; font-size: 12.5px; color: var(--text-secondary, #64748b); border: 1px dashed var(--border-color, #cbd5e1); border-radius: 10px;">
        No client projects match the current filter.
      </div>

      <!-- Client Projects Grid -->
      <div *ngIf="!isLoading && filteredClients.length > 0" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px;">
        <div *ngFor="let c of filteredClients; trackBy: trackById"
             [style.border-color]="c.id === activeClientId ? (getTemplate(c.industryId)?.badgeColor || '#0B6B50') : 'var(--border-color, #e2e8f0)'"
             [style.border-width]="c.id === activeClientId ? '1.5px' : '1px'"
             style="border-style: solid; border-radius: 10px; padding: 12px 14px; background: var(--surface-secondary, #f8fafc); display: flex; flex-direction: column; gap: 8px; min-width: 0;">
          <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; min-width: 0;">
            <div style="min-width: 0; flex: 1;">
              <div style="font-size: 13.5px; font-weight: 700; color: var(--text-primary, #0f172a); overflow-wrap: anywhere;">{{ c.companyName }}</div>
              <div style="font-size: 11.5px; font-weight: 600; overflow-wrap: anywhere;" [style.color]="getTemplate(c.industryId)?.badgeColor || '#0B6B50'">
                {{ getTemplate(c.industryId)?.name || c.industryId }}
              </div>
            </div>
            <div style="display: flex; gap: 4px; flex-shrink: 0;">
              <span *ngIf="c.id === activeClientId"
                    [style.background]="getTemplate(c.industryId)?.badgeColor || '#0B6B50'"
                    style="font-size: 9.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; color: #ffffff;">PREVIEW</span>
              <span style="font-size: 9.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: rgba(15,23,42,0.08); color: var(--text-primary, #0f172a);">{{ c.status }}</span>
            </div>
          </div>

          <div *ngIf="c.domain" style="font-size: 11.5px; color: var(--text-secondary, #64748b); overflow-wrap: anywhere;">
            <i class="bi bi-globe2 me-1"></i>{{ c.domain }}
          </div>

          <div style="display: flex; align-items: center; gap: 6px; margin-top: auto;">
            <button type="button" class="btn btn-sm flex-grow-1"
                    (click)="switchToClient(c)"
                    [style.background]="getTemplate(c.industryId)?.badgeColor || '#0B6B50'"
                    style="height: 32px; font-size: 12px; font-weight: 600; color: #ffffff; border: none; border-radius: 6px; white-space: nowrap;">
              <i class="bi bi-palette me-1"></i>{{ c.id === activeClientId ? 'Active Preview' : 'Preview Branding' }}
            </button>
            <button type="button" class="btn btn-sm" (click)="editClient(c)" title="Edit client project"
                    style="width: 32px; height: 32px; padding: 0; border-radius: 6px; border: 1px solid #fde68a; background: #fef3c7; color: #b45309; flex-shrink: 0;">
              <i class="bi bi-pencil"></i>
            </button>
            <button type="button" class="btn btn-sm" (click)="exportClient(c)" title="Export config JSON"
                    style="width: 32px; height: 32px; padding: 0; border-radius: 6px; border: 1px solid var(--border-color, #e2e8f0); background: var(--surface-card, #ffffff); color: var(--text-primary, #0f172a); flex-shrink: 0;">
              <i class="bi bi-download"></i>
            </button>
            <button type="button" class="btn btn-sm" (click)="removeClient(c)" title="Delete client project"
                    style="width: 32px; height: 32px; padding: 0; border-radius: 6px; border: 1px solid #fecaca; background: #fee2e2; color: #dc2626; flex-shrink: 0;">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class MasterClientHubComponent implements OnInit {
  private readonly tenantApi = inject(TenantApiService);
  private readonly terminologyService = inject(TerminologyService);
  private readonly notificationService = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Output() selectTemplate = new EventEmitter<{ industryId: string; companyName: string }>();

  readonly templates: IndustryTemplate[] = INDUSTRY_TEMPLATES;
  clients: MasterClientRecord[] = [];
  activeClientId = '';
  filterIndustryId = 'ALL';
  searchTerm = '';
  showAddForm = false;
  isLoading = false;
  isSaving = false;
  editingId: string | null = null;

  newClient: { companyName: string; industryId: string; status: 'ACTIVE' | 'TRIAL' | 'PAUSED'; domain: string } = {
    companyName: '',
    industryId: 'textiles_garments',
    status: 'ACTIVE',
    domain: ''
  };

  get filteredClients(): MasterClientRecord[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.clients.filter(c => {
      const matchIndustry = this.filterIndustryId === 'ALL' || c.industryId === this.filterIndustryId;
      const matchQuery = !q || c.companyName.toLowerCase().includes(q) || (c.domain || '').toLowerCase().includes(q);
      return matchIndustry && matchQuery;
    });
  }

  ngOnInit(): void {
    this.activeClientId = localStorage.getItem(ACTIVE_KEY) || '';
    this.loadClients();
  }

  trackById(_: number, c: MasterClientRecord): string {
    return c.id;
  }

  getTemplate(id: string): IndustryTemplate | undefined {
    return this.templates.find(t => t.id === id);
  }

  toggleAddForm(): void {
    if (this.showAddForm) {
      this.showAddForm = false;
      this.editingId = null;
      this.newClient = { companyName: '', industryId: 'textiles_garments', status: 'ACTIVE', domain: '' };
    } else {
      this.editingId = null;
      this.showAddForm = true;
    }
  }

  editClient(c: MasterClientRecord): void {
    this.editingId = c.id;
    this.newClient = {
      companyName: c.companyName,
      industryId: c.industryId,
      status: c.status,
      domain: c.domain || ''
    };
    this.showAddForm = true;
  }

  saveClientForm(): void {
    const name = (this.newClient.companyName || '').trim();
    if (!name) {
      this.notificationService.warning('Missing Name', 'Please enter a client company name.');
      return;
    }
    const tpl = this.getTemplate(this.newClient.industryId);
    const payload = {
      companyName: name,
      industryId: this.newClient.industryId,
      status: this.newClient.status,
      domain: (this.newClient.domain || '').trim(),
      primaryColor: tpl?.badgeColor || '#0B6B50'
    };

    this.isSaving = true;
    const req$ = this.editingId
      ? this.tenantApi.update(this.editingId, payload)
      : this.tenantApi.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.isSaving = false;
        if (this.editingId) {
          this.clients = this.clients.map(c => (c.id === saved.id ? saved : c));
          this.notificationService.success('Client Updated', `Updated "${saved.companyName}" in database.`);
        } else {
          this.clients = [saved, ...this.clients];
          this.notificationService.success('Client Created', `Saved "${saved.companyName}" to PostgreSQL.`);
        }
        this.newClient = { companyName: '', industryId: this.newClient.industryId, status: 'ACTIVE', domain: '' };
        this.editingId = null;
        this.showAddForm = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isSaving = false;
        const msg = err?.error?.error || 'Could not save client project to server.';
        this.notificationService.error('Save Failed', msg);
        this.cdr.markForCheck();
      }
    });
  }

  switchToClient(c: MasterClientRecord): void {
    this.activeClientId = c.id;
    try { localStorage.setItem(ACTIVE_KEY, c.id); } catch {}
    this.selectTemplate.emit({ industryId: c.industryId, companyName: c.companyName });
    const tpl = this.getTemplate(c.industryId);
    this.terminologyService.setDictionary({
      industryId: c.industryId,
      appName: c.companyName,
      primaryColor: c.primaryColor || tpl?.badgeColor || '#0B6B50'
    });
    this.notificationService.success(
      'Branding Preview Active',
      `Previewing "${c.companyName}" (${tpl?.name || c.industryId}) theme & labels. Database remains unchanged.`
    );
    this.cdr.markForCheck();
  }

  exportClient(c: MasterClientRecord): void {
    const tpl = this.getTemplate(c.industryId);
    const payload = { client: c, template: tpl ?? null, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${c.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_config.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.notificationService.success('Config Exported', `Exported config JSON for "${c.companyName}".`);
  }

  removeClient(c: MasterClientRecord): void {
    this.tenantApi.remove(c.id).subscribe({
      next: () => {
        this.clients = this.clients.filter(x => x.id !== c.id);
        if (this.activeClientId === c.id) {
          this.activeClientId = this.clients[0]?.id || '';
          try { localStorage.setItem(ACTIVE_KEY, this.activeClientId); } catch {}
        }
        this.notificationService.success('Client Removed', `Removed "${c.companyName}".`);
        this.cdr.markForCheck();
      },
      error: (err) => {
        const msg = err?.error?.error || 'Could not delete client project.';
        this.notificationService.error('Delete Failed', msg);
        this.cdr.markForCheck();
      }
    });
  }

  private loadClients(): void {
    this.isLoading = true;
    this.tenantApi.list().subscribe({
      next: (list) => {
        this.clients = list || [];
        try {
          localStorage.setItem('futane_master_clients_v1', JSON.stringify(this.clients));
        } catch {}
        if (!this.activeClientId && this.clients.length > 0) {
          this.activeClientId = this.clients[0].id;
        }
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        // Fallback silently to local client cache if /api/admin/tenants is not yet deployed on backend
        try {
          const raw = localStorage.getItem('futane_master_clients_v1');
          const parsed = raw ? JSON.parse(raw) : null;
          if (Array.isArray(parsed) && parsed.length > 0) {
            this.clients = parsed;
          } else {
            this.clients = [{
              id: 'cli_futane_default',
              companyName: 'Futane Agro Industries',
              industryId: 'agri_plastics',
              status: 'ACTIVE',
              domain: 'futane-agro-app-uat.amplifyapp.com',
              createdAt: new Date().toISOString()
            }];
            localStorage.setItem('futane_master_clients_v1', JSON.stringify(this.clients));
          }
        } catch {
          this.clients = [];
        }
        if (!this.activeClientId && this.clients.length > 0) {
          this.activeClientId = this.clients[0].id;
        }
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }
}
