import { Component, EventEmitter, OnInit, Output, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { INDUSTRY_TEMPLATES, IndustryTemplate } from '../../../models/enterprise-customizations.data';
import { TerminologyService } from '../../../services/terminology.service';
import { NotificationService } from '../../../services/notification.service';

export interface MasterClientRecord {
  id: string;
  companyName: string;
  industryId: string;
  status: 'ACTIVE' | 'TRIAL' | 'PAUSED';
  domain?: string;
  notes?: string;
  createdAt: string;
}

const STORAGE_KEY = 'futane_master_clients_v1';
const ACTIVE_KEY = 'futane_active_master_client_id';

@Component({
  selector: 'app-master-clients',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="config-card mb-3" style="background: var(--surface-card, #ffffff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 14px; padding: 16px 20px;">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 34px; height: 34px; border-radius: 9px; background: var(--brand-primary, #0B6B50); color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 16px;">
            <i class="bi bi-diagram-3"></i>
          </div>
          <div>
            <h4 style="margin: 0; font-size: 14.5px; font-weight: 700; color: var(--text-primary, #0f172a);">Master Client Hub — All Projects &amp; Tenants</h4>
            <p style="margin: 0; font-size: 12px; color: var(--text-secondary, #64748b);">Manage all client companies by industry template from one dashboard. Click <strong>Switch</strong> to re-theme &amp; re-label the app.</p>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <select [(ngModel)]="filterIndustryId" class="form-select form-select-sm" style="width: auto; min-width: 170px; height: 34px; font-size: 12.5px;">
            <option value="ALL">All Industries ({{ clients.length }})</option>
            <option *ngFor="let t of templates" [value]="t.id">{{ t.name }}</option>
          </select>
          <button type="button" class="btn btn-sm"
                  (click)="toggleAddForm()"
                  style="height: 34px; font-size: 12.5px; font-weight: 600; background: var(--brand-primary, #0B6B50); color: #ffffff; border: none; border-radius: 7px; padding: 0 12px;">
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
            <label style="font-size: 11.5px; font-weight: 600; color: var(--text-secondary, #64748b); display: block; margin-bottom: 4px;">Subdomain / Notes</label>
            <input [(ngModel)]="newClient.domain" type="text" class="form-control form-control-sm" placeholder="e.g. apex.futane-erp.in" style="height: 36px;">
          </div>
          <div>
            <button type="button" class="btn btn-sm w-100"
                    (click)="saveClientForm()"
                    style="height: 36px; font-weight: 600; background: var(--brand-primary, #0B6B50); color: #ffffff; border: none; border-radius: 7px;">
              <i class="bi bi-check2 me-1"></i> {{ editingId ? 'Save Changes' : 'Create Client' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Client Projects Grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px;">
        <div *ngFor="let c of filteredClients"
             [style.border-color]="c.id === activeClientId ? (getTemplate(c.industryId)?.badgeColor || '#0B6B50') : 'var(--border-color, #e2e8f0)'"
             [style.border-width]="c.id === activeClientId ? '1.5px' : '1px'"
             style="border-style: solid; border-radius: 10px; padding: 12px 14px; background: var(--surface-secondary, #f8fafc); display: flex; flex-direction: column; gap: 8px;">
          <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;">
            <div style="min-width: 0;">
              <div style="font-size: 13.5px; font-weight: 700; color: var(--text-primary, #0f172a); overflow-wrap: anywhere;">{{ c.companyName }}</div>
              <div style="font-size: 11.5px; font-weight: 600;" [style.color]="getTemplate(c.industryId)?.badgeColor || '#0B6B50'">
                {{ getTemplate(c.industryId)?.name || c.industryId }}
              </div>
            </div>
            <div style="display: flex; gap: 4px; flex-shrink: 0;">
              <span *ngIf="c.id === activeClientId"
                    [style.background]="getTemplate(c.industryId)?.badgeColor || '#0B6B50'"
                    style="font-size: 9.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; color: #ffffff;">CURRENT</span>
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
                    style="height: 32px; font-size: 12px; font-weight: 600; color: #ffffff; border: none; border-radius: 6px;">
              <i class="bi" [ngClass]="c.id === activeClientId ? 'bi-check2-circle' : 'bi-box-arrow-in-right'"></i>
              {{ c.id === activeClientId ? ' Active' : ' Switch' }}
            </button>
            <button type="button" class="btn btn-sm"
                    (click)="editClient(c)"
                    title="Edit client project"
                    aria-label="Edit client project"
                    style="height: 32px; width: 32px; padding: 0; border-radius: 6px; border: 1px solid var(--border-color, #cbd5e1); background: var(--surface-card, #ffffff); color: var(--text-primary, #0f172a);">
              <i class="bi bi-pencil"></i>
            </button>
            <button type="button" class="btn btn-sm"
                    (click)="exportClient(c)"
                    title="Export client configuration JSON"
                    aria-label="Export client configuration JSON"
                    style="height: 32px; width: 32px; padding: 0; border-radius: 6px; border: 1px solid var(--border-color, #cbd5e1); background: var(--surface-card, #ffffff); color: var(--text-primary, #0f172a);">
              <i class="bi bi-download"></i>
            </button>
            <button type="button" class="btn btn-sm"
                    (click)="removeClient(c.id)"
                    title="Remove client entry"
                    aria-label="Remove client entry"
                    style="height: 32px; width: 32px; padding: 0; border-radius: 6px; border: 1px solid var(--border-color, #cbd5e1); background: var(--surface-card, #ffffff); color: #dc2626;">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class MasterClientHubComponent implements OnInit {
  private terminologyService = inject(TerminologyService);
  private notificationService = inject(NotificationService);

  @Output() selectTemplate = new EventEmitter<{ industryId: string; companyName: string }>();

  templates: IndustryTemplate[] = INDUSTRY_TEMPLATES;
  clients: MasterClientRecord[] = [];
  activeClientId = '';
  filterIndustryId = 'ALL';
  showAddForm = false;
  editingId: string | null = null;

  newClient: { companyName: string; industryId: string; status: 'ACTIVE' | 'TRIAL' | 'PAUSED'; domain: string } = {
    companyName: '',
    industryId: 'textiles_garments',
    status: 'ACTIVE',
    domain: ''
  };

  ngOnInit(): void {
    this.loadClients();
  }

  get filteredClients(): MasterClientRecord[] {
    if (this.filterIndustryId === 'ALL') return this.clients;
    return this.clients.filter(c => c.industryId === this.filterIndustryId);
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
    if (this.editingId) {
      this.clients = this.clients.map(c =>
        c.id === this.editingId
          ? { ...c, companyName: name, industryId: this.newClient.industryId, status: this.newClient.status, domain: (this.newClient.domain || '').trim() }
          : c
      );
      if (this.activeClientId === this.editingId) {
        const updated = this.clients.find(c => c.id === this.editingId);
        if (updated) this.switchToClient(updated);
      }
      this.notificationService.success(`Updated client "${name}".`);
    } else {
      const rec: MasterClientRecord = {
        id: 'cli_' + Date.now(),
        companyName: name,
        industryId: this.newClient.industryId,
        status: this.newClient.status,
        domain: (this.newClient.domain || '').trim(),
        createdAt: new Date().toISOString()
      };
      this.clients = [rec, ...this.clients];
      this.notificationService.success(`Added client "${name}" to Master Client Hub.`);
    }
    this.saveClients();
    this.newClient = { companyName: '', industryId: this.newClient.industryId, status: 'ACTIVE', domain: '' };
    this.editingId = null;
    this.showAddForm = false;
  }

  switchToClient(c: MasterClientRecord): void {
    this.activeClientId = c.id;
    try { localStorage.setItem(ACTIVE_KEY, c.id); } catch {}
    this.selectTemplate.emit({ industryId: c.industryId, companyName: c.companyName });
    const tpl = this.getTemplate(c.industryId);
    this.terminologyService.setDictionary({
      industryId: c.industryId,
      appName: c.companyName,
      primaryColor: tpl?.badgeColor || '#0B6B50'
    });
    this.notificationService.success(`Switched workspace branding to "${c.companyName}" (${tpl?.name || c.industryId}).`);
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
    this.notificationService.success(`Exported config for "${c.companyName}".`);
  }

  removeClient(id: string): void {
    this.clients = this.clients.filter(c => c.id !== id);
    if (this.activeClientId === id) {
      this.activeClientId = this.clients[0]?.id || '';
      try { localStorage.setItem(ACTIVE_KEY, this.activeClientId); } catch {}
    }
    this.saveClients();
  }

  private loadClients(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.clients = parsed;
          this.activeClientId = localStorage.getItem(ACTIVE_KEY) || this.clients[0].id;
          return;
        }
      }
    } catch {}
    this.clients = [
      {
        id: 'cli_futane_default',
        companyName: 'Futane Agro Industries',
        industryId: 'agri_plastics',
        status: 'ACTIVE',
        domain: 'futane-agro-app-uat.amplifyapp.com',
        createdAt: new Date().toISOString()
      }
    ];
    this.activeClientId = this.clients[0].id;
    this.saveClients();
  }

  private saveClients(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.clients));
    } catch {}
  }
}
