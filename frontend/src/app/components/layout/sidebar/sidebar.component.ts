import { Component, Input, Output, EventEmitter, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '../../../translate.service';
import { TerminologyService } from '../../../services/terminology.service';
import { AppVersionService } from '../../../services/app-version.service';
import { INDUSTRY_TEMPLATES, IndustryTemplate } from '../../../models/enterprise-customizations.data';

/**
 * Modular Navigation Sidebar & Collapsible Icon Rail.
 *
 * Capabilities:
 * - Dynamic Module Navigation: Groups ERP features into logical operational domains (Commercial, Manufacturing,
 *   Workforce, Logistics, Treasury, Enterprise Governance).
 * - Dynamic RBAC Masking: Inspects `accessibleTabs` input to hide unauthorized navigation items.
 * - Multi-Viewport Ergonomics: Operates as an expandable off-canvas drawer on mobile screens and an icon rail on desktop.
 * - Dynamic White-Label Terminology: Dynamically adapts module titles per industry preset via `TerminologyService`.
 */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarComponent implements OnInit {
  public terminologyService = inject(TerminologyService);
  public versionService = inject(AppVersionService);
  @Input() isSidebarOpen: boolean = false;
  @Input() isCollapsed: boolean = false;
  @Input() loggedInUser: any = null;
  @Input() activeTab: string = 'dashboard';
  @Input() accessibleTabs: { [key: string]: boolean } = {};
  @Input() currentLang: string = 'en';

  @Output() onToggleSidebar = new EventEmitter<void>();
  @Output() onToggleCollapse = new EventEmitter<void>();
  @Output() onSwitchTab = new EventEmitter<string>();
  @Output() onPrefetchTab = new EventEmitter<string>();

  prefetchTab(tab: string) {
    this.onPrefetchTab.emit(tab);
  }

  get isSuperAdmin(): boolean {
    const role = (this.loggedInUser?.role || '').toUpperCase();
    return role === 'SUPER_ADMIN' || role === 'SUPERADMIN';
  }

  showUserCard: boolean = true;
  collapsedSections: { [key: string]: boolean } = {};

  ngOnInit() {
    const savedCardState = localStorage.getItem('sidebar_user_card_visible');
    if (savedCardState !== null) {
      this.showUserCard = savedCardState === 'true';
    }
  }

  toggleSidebar() {
    this.onToggleSidebar.emit();
  }

  toggleCollapse() {
    this.onToggleCollapse.emit();
  }

  switchTab(tab: string) {
    this.onSwitchTab.emit(tab);
  }

  toggleUserCard() {
    this.showUserCard = !this.showUserCard;
    localStorage.setItem('sidebar_user_card_visible', this.showUserCard ? 'true' : 'false');
  }

  toggleSection(sectionKey: string) {
    this.collapsedSections[sectionKey] = !this.collapsedSections[sectionKey];
  }

  /** Active industry template derived from TerminologyService (defaults to agri_plastics). */
  get activeTemplate(): IndustryTemplate | undefined {
    const industryId = this.terminologyService.get('industryId') || 'agri_plastics';
    return INDUSTRY_TEMPLATES.find(t => t.id === industryId);
  }

  /**
   * Returns true only when BOTH RBAC (`accessibleTabs`) AND the active industry
   * template's `enabledModules` allow this tab. Never weakens RBAC.
   */
  isModuleVisible(tabKey: string): boolean {
    if (!this.accessibleTabs[tabKey]) {
      return false;
    }
    const tpl = this.activeTemplate;
    if (!tpl || !tpl.enabledModules || tpl.enabledModules.length === 0) {
      return true;
    }
    // Map sidebar alias keys to template module keys
    const normalizedKey = tabKey.replace(/-/g, '_');
    const knownModuleKeys = ['dashboard', 'production', 'inventory', 'raw_materials', 'machines', 'parties', 'sales', 'dispatch'];
    if (!knownModuleKeys.includes(normalizedKey)) {
      return true;
    }
    return tpl.enabledModules.includes(normalizedKey);
  }

  /** Returns the industry template tab label override when set, otherwise the translated fallback. */
  getTabLabel(tabKey: string, fallback: string): string {
    const tpl = this.activeTemplate;
    const normalizedKey = tabKey.replace(/-/g, '_');
    // Keep default agri_plastics label untouched when unchanged
    if (!tpl || tpl.id === 'agri_plastics') {
      return fallback;
    }
    return tpl.tabs?.[normalizedKey] || fallback;
  }
}
