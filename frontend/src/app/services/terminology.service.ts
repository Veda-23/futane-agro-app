import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface TerminologyDictionary {
  industryId?: string;
  appName: string;
  primaryColor?: string;
  itemUnitSingular: string;
  itemUnitPlural: string;
  clientLabel?: string;
  batchLabel?: string;
  toolLabel?: string;
  rawMaterialSingular: string;
  rawMaterialPlural: string;
  productionMachineSingular: string;
  productionMachinePlural: string;
  inventorySectionName: string;
  currencySymbol: string;
  currencyCode: string;
}

export const DEFAULT_TERMINOLOGY: TerminologyDictionary = {
  industryId: 'agri_plastics',
  appName: 'Futane Agro ERP',
  primaryColor: '#0B6B50',
  itemUnitSingular: 'Crate',
  itemUnitPlural: 'Crates',
  clientLabel: 'Party / Mandi',
  batchLabel: 'Production Batch',
  toolLabel: 'Mould Code',
  rawMaterialSingular: 'Polymer Raw Material',
  rawMaterialPlural: 'Polymer Raw Materials',
  productionMachineSingular: 'Injection Molding Machine',
  productionMachinePlural: 'Injection Molding Machines',
  inventorySectionName: 'Finished Goods Crates Warehouse Stock',
  currencySymbol: '₹',
  currencyCode: 'INR'
};

export const INDUSTRY_PRESET_TERMINOLOGY: Record<string, Partial<TerminologyDictionary>> = {
  agri_plastics: {
    industryId: 'agri_plastics',
    appName: 'AgroPlas Manufacturing ERP',
    primaryColor: '#059669',
    itemUnitSingular: 'Crate',
    itemUnitPlural: 'Crates',
    clientLabel: 'Party / Mandi',
    batchLabel: 'Production Batch',
    toolLabel: 'Mould Code',
    rawMaterialSingular: 'HDPE / PP Granule',
    rawMaterialPlural: 'HDPE / PP Granules',
    productionMachineSingular: 'Injection Molding Machine',
    productionMachinePlural: 'Injection Molding Machines',
    inventorySectionName: 'Finished Goods Crates Warehouse Stock'
  },
  plastics_moulding: {
    industryId: 'plastics_moulding',
    appName: 'PolyMould Industrial ERP',
    primaryColor: '#2563eb',
    itemUnitSingular: 'Piece (No)',
    itemUnitPlural: 'Pieces (Nos)',
    clientLabel: 'OEM Customer',
    batchLabel: 'Moulding Lot',
    toolLabel: 'Die / Tooling Set',
    rawMaterialSingular: 'Polymer Resin',
    rawMaterialPlural: 'Polymer Resin / Masterbatch',
    productionMachineSingular: 'Injection / Blow Moulder',
    productionMachinePlural: 'Injection & Blow Moulding Machines',
    inventorySectionName: 'Moulded Parts Warehouse Stock'
  },
  textiles_garments: {
    industryId: 'textiles_garments',
    appName: 'TexCraft Global ERP',
    primaryColor: '#7c3aed',
    itemUnitSingular: 'Meter / Roll',
    itemUnitPlural: 'Meters / Rolls',
    clientLabel: 'Buyer / Retail Brand',
    batchLabel: 'Dyeing / Weave Lot',
    toolLabel: 'Loom / Pattern Spec',
    rawMaterialSingular: 'Yarn / Grey Fabric',
    rawMaterialPlural: 'Yarn & Grey Fabric',
    productionMachineSingular: 'Weaving Loom',
    productionMachinePlural: 'Weaving & Spinning Looms',
    inventorySectionName: 'Finished Fabric Rolls Warehouse Stock'
  },
  textiles: {
    industryId: 'textiles_garments',
    appName: 'TexCraft Global ERP',
    primaryColor: '#7c3aed',
    itemUnitSingular: 'Meter / Roll',
    itemUnitPlural: 'Meters / Rolls',
    clientLabel: 'Buyer / Retail Brand',
    batchLabel: 'Dyeing / Weave Lot',
    toolLabel: 'Loom / Pattern Spec',
    rawMaterialSingular: 'Yarn / Grey Fabric',
    rawMaterialPlural: 'Yarn & Grey Fabric',
    productionMachineSingular: 'Weaving Loom',
    productionMachinePlural: 'Weaving & Spinning Looms',
    inventorySectionName: 'Finished Fabric Rolls Warehouse Stock'
  },
  auto_engineering: {
    industryId: 'auto_engineering',
    appName: 'ApexPrecision Automotive ERP',
    primaryColor: '#dc2626',
    itemUnitSingular: 'Finished Assembly',
    itemUnitPlural: 'Finished Assemblies',
    clientLabel: 'Tier-1 Auto Client',
    batchLabel: 'Job Order / Heat No',
    toolLabel: 'CNC Jig / Fixture',
    rawMaterialSingular: 'Forged Billet / Sheet Metal',
    rawMaterialPlural: 'Forged Billets / Sheet Metal',
    productionMachineSingular: 'CNC Milling Machine',
    productionMachinePlural: 'CNC & Machining Centers',
    inventorySectionName: 'Finished Assemblies Warehouse Stock'
  },
  pharma_lifesciences: {
    industryId: 'pharma_lifesciences',
    appName: 'PharmaTrust GMP ERP',
    primaryColor: '#0891b2',
    itemUnitSingular: 'Bottle / Strip',
    itemUnitPlural: 'Bottles / Strips',
    clientLabel: 'Hospital / Stockist',
    batchLabel: 'Clinical Lot / Assay Run',
    toolLabel: 'Sterile Reactor / Press',
    rawMaterialSingular: 'API / Excipient',
    rawMaterialPlural: 'API / Excipients',
    productionMachineSingular: 'Sterile Reactor / Tablet Press',
    productionMachinePlural: 'GMP Reactors & Tablet Presses',
    inventorySectionName: 'GMP Finished Stock Warehouse'
  },
  fmcg_trading: {
    industryId: 'fmcg_trading',
    appName: 'NexusFMCG Distribution ERP',
    primaryColor: '#d97706',
    itemUnitSingular: 'Outer Case (Carton)',
    itemUnitPlural: 'Outer Cases (Cartons)',
    clientLabel: 'Distributor / Super-Stockist',
    batchLabel: 'Packing Run',
    toolLabel: 'Carton Sealer / Line',
    rawMaterialSingular: 'Bulk Pack',
    rawMaterialPlural: 'Finished Bulk Packs',
    productionMachineSingular: 'Packaging Line',
    productionMachinePlural: 'Packaging & Filling Lines',
    inventorySectionName: 'Distribution Center Stock'
  },
  food_processing: {
    industryId: 'food_processing',
    appName: 'Harvest Food Processing ERP',
    primaryColor: '#d97706',
    itemUnitSingular: 'Case / Carton',
    itemUnitPlural: 'Cases / Cartons',
    rawMaterialSingular: 'Raw Ingredient',
    rawMaterialPlural: 'Bulk Ingredients & Produce',
    productionMachineSingular: 'Processing Line',
    productionMachinePlural: 'Processing & Packaging Lines',
    inventorySectionName: 'Packaged Goods Warehouse Stock'
  },
  electronics: {
    industryId: 'electronics',
    appName: 'CircuitTech Discrete ERP',
    primaryColor: '#2563eb',
    itemUnitSingular: 'Unit / Module',
    itemUnitPlural: 'Units / Modules',
    rawMaterialSingular: 'Component Reel',
    rawMaterialPlural: 'Electronic Components & PCBs',
    productionMachineSingular: 'SMT Pick-and-Place',
    productionMachinePlural: 'SMT Assembly Lines',
    inventorySectionName: 'Finished Units Warehouse Stock'
  },
  general_discrete: {
    industryId: 'general_discrete',
    appName: 'Enterprise Discrete ERP',
    primaryColor: '#0B6B50',
    itemUnitSingular: 'Finished Unit',
    itemUnitPlural: 'Finished Units',
    rawMaterialSingular: 'Raw Material',
    rawMaterialPlural: 'Raw Materials & Parts',
    productionMachineSingular: 'Production Machine',
    productionMachinePlural: 'Production Machinery',
    inventorySectionName: 'Finished Goods Warehouse Stock'
  }
};

/**
 * Dynamic Multi-Tenant White-Label Terminology Engine.
 * <p>
 * Allows the Futane Agro ERP frontend to morph its business vocabulary dynamically per tenant without code redeployments:
 * <ul>
 *   <li><b>Industry Vocabulary Presets:</b> Supports pre-packaged dictionaries for Agri-Plastics (Crates / Polymer),
 *       Textiles (Fabric Rolls / Yarn & Loom), Food Processing (Cartons / Raw Ingredients), Electronics (Modules / Component Reels),
 *       and General Discrete Manufacturing.</li>
 *   <li><b>Cross-Tab Synchronization:</b> Listens to browser {@code 'storage'} events to immediately update
 *       sibling tabs when an administrator changes tenant vocabulary settings in another window.</li>
 *   <li><b>Reactive State:</b> Exposes {@link #terms$} Observable and synchronous {@link #current} getters
 *       consumed by components, pipes, and template interpolations.</li>
 * </ul>
 */
@Injectable({
  providedIn: 'root'
})
export class TerminologyService {
  private readonly storageKey = 'erp_tenant_terminology';
  private termSubject = new BehaviorSubject<TerminologyDictionary>(this.loadInitial());

  terms$: Observable<TerminologyDictionary> = this.termSubject.asObservable();

  constructor() {
    this.applyBrandColor(this.current.primaryColor);
    // Listen to storage events across tabs
    window.addEventListener('storage', (e) => {
      if (!e.key || e.key === this.storageKey || e.key === 'futane_tenant_config') {
        const next = this.loadInitial();
        this.termSubject.next(next);
        this.applyBrandColor(next.primaryColor);
      }
    });
  }

  applyBrandColor(hex?: string) {
    if (!hex || typeof document === 'undefined') return;
    const targets: CSSStyleDeclaration[] = [document.documentElement.style];
    if (document.body) {
      targets.push(document.body.style);
    }
    for (const s of targets) {
      s.setProperty('--brand-primary', hex);
      s.setProperty('--brand-primary-hover', hex);
      s.setProperty('--primary', hex);
      s.setProperty('--primary-active', hex);
      s.setProperty('--bs-primary', hex);
      s.setProperty('--bg-sidebar-active', hex);
      s.setProperty('--border-focus', hex);
      s.setProperty('--doc-theme', hex);
      s.setProperty('--primary-gradient', `linear-gradient(135deg, ${hex} 0%, ${hex}dd 100%)`);
    }
  }

  get current(): TerminologyDictionary {
    return this.termSubject.value;
  }

  get(key: keyof TerminologyDictionary): string {
    return this.current[key] || DEFAULT_TERMINOLOGY[key] || '';
  }

  setDictionary(partial: Partial<TerminologyDictionary>) {
    const updated = { ...this.current, ...partial };
    this.termSubject.next(updated);
    if (partial.primaryColor) {
      this.applyBrandColor(partial.primaryColor);
    }
    if (partial.appName && typeof document !== 'undefined') {
      document.title = partial.appName;
    }
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(updated));
      const rawCfg = localStorage.getItem('futane_tenant_config');
      const cfg = rawCfg ? JSON.parse(rawCfg) : {};
      if (partial.appName) cfg['brand.app_title'] = partial.appName;
      if (partial.primaryColor) cfg['brand.primary_color'] = partial.primaryColor;
      if (partial.industryId) cfg['brand.industry_template'] = partial.industryId;
      localStorage.setItem('futane_tenant_config', JSON.stringify(cfg));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('storage'));
      }
    } catch (e) {
      // safe fallback
    }
  }

  applyIndustryPreset(presetKey: string) {
    const preset = INDUSTRY_PRESET_TERMINOLOGY[presetKey];
    if (preset) {
      this.setDictionary(preset);
    }
  }

  resetToDefaults() {
    this.termSubject.next(DEFAULT_TERMINOLOGY);
    localStorage.removeItem(this.storageKey);
  }

  private loadInitial(): TerminologyDictionary {
    try {
      let savedAppName = '';
      const rawCfg = localStorage.getItem('futane_tenant_config');
      if (rawCfg) {
        const cfg = JSON.parse(rawCfg);
        if (cfg['brand.app_title']) {
          savedAppName = cfg['brand.app_title'];
        }
      }

      const saved = localStorage.getItem(this.storageKey);
      if (saved) {
        const dict = { ...DEFAULT_TERMINOLOGY, ...JSON.parse(saved) };
        if (savedAppName) dict.appName = savedAppName;
        return dict;
      }

      if (savedAppName) {
        return { ...DEFAULT_TERMINOLOGY, appName: savedAppName };
      }
    } catch (e) {
      // ignore
    }
    return { ...DEFAULT_TERMINOLOGY };
  }
}
