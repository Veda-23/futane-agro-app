# MASTER_RESPONSIVE_BI_AND_DATA_ORCHESTRATION_PROMPT.md
# Futane Agro ERP — 100% Viewport Data-Centric BI Architecture & Zero-Clipping Directive

> **DOCUMENT ID:** FA-SPEC-BI-RESPONSIVE-2026-V1  
> **CLASSIFICATION:** Executive Production Standard & Autonomous LLM Directives  
> **APPLIES TO:** Futane Agro ERP Frontend (`frontend/src/app/components/features/analytics/`) & Global Layout Orchestration  
> **INVARIANT GUARANTEE:** Zero horizontal overflow, zero visual clipping at 100% viewport zoom, seamless laptop/desktop/tablet scaling, and high-velocity read/write caching.

---

## 1. Executive Directive & Architectural Problem Statement

### 1.1 Root Cause of Visual Truncation (The "41," Truncation Bug)
On enterprise laptop displays (1366×768 or 1536×864 at 125%–150% Windows DPI scaling, resulting in 1024px–1126px effective viewport width), child components inside `.main-content` experienced horizontal overflow clipping due to:
1. **Rigid Grid Column Declarations**: Declarations such as `grid-template-columns: repeat(5, minmax(0, 1fr))` require a minimum content footprint of ~1050px. When combined with a 240px fixed navigation sidebar and 36px content-body padding, the required layout width reaches 1326px, overflowing a 1024px/1126px viewport.
2. **Hidden Overflow Truncation**: Global `overflow-x: hidden` on layout wrappers silently clips the overflowing right edge without rendering horizontal scrollbars, truncating KPI metrics (e.g., `41,215 crates (42%)` truncated to `41,`) and hiding the primary `Sync Telemetry` action button.
3. **Hardcoded Media Query Breakpoints**: Breakpoints at `1360px` fail on standard 1366px screens with DPI scaling, leaving cards in overcrowded multi-column layouts.

### 1.2 Non-Negotiable Invariants
1. **100% Viewport Invariant**: Every card, table, KPI ribbon, bar chart, and action header MUST compute to $\le 100\%$ of its immediate parent container with `box-sizing: border-box`.
2. **Zero Truncation Guarantee**: Quantitative numbers, percentages, and status chips MUST employ `min-width: 0`, flexible wrapping, and responsive font-scaling (`clamp()`) to ensure no digit is clipped.
3. **Full Tab Expansion**: The Analytics suite MUST feature a comprehensive 7-tab classification ribbon:
   - `cockpit` (Telemetry Cockpit — Live Plant Floor)
   - `reports` (Reports & Ledgers Grid — Tabular Audit)
   - `embed` (Power BI & Grafana Cloud Stream)
   - `financial` (Financial & Margin Velocity — EBITDA, COGS, Cash Flow)
   - `fleet` (SCADA Machine Fleet Telemetry — 26 Injection Lines OEE)
   - `inventory-flow` (Supply Chain & Silo Inventory — Burn-rate, Provenance)
   - `customer-analytics` (Customer & Regional Velocity — Debtor Aging, OTIF)
4. **Data Population Mandate**: Every tab across the entire ERP MUST be pre-loaded, resilient against null backend payloads, and populate rich fallback datasets to avoid blank/broken states.

---

## 2. Responsive Layout & CSS Grid Design Specification

### 2.1 Fluid Container Hierarchy
```mermaid
flowchart TD
    Window["Browser Viewport (100vw, 1024px - 1920px)"]
    AppContainer["app-container (display: flex; min-height: 100vh; overflow-x: hidden)"]
    Sidebar["app-sidebar (width: 240px or 68px collapsed; flex-shrink: 0)"]
    MainContent["main-content (width: calc(100% - sidebar); min-width: 0; flex: 1)"]
    ContentBody["content-body (padding: 12px 16px; width: 100%; box-sizing: border-box; min-width: 0)"]
    AnalyticsContainer["analytics-container (width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box)"]

    Window --> AppContainer
    AppContainer --> Sidebar
    AppContainer --> MainContent
    MainContent --> ContentBody
    ContentBody --> AnalyticsContainer
```

### 2.2 Breakpoint Matrix for BI Dashboards
| Viewport Width ($W$) | KPI Columns | 2-Col Cockpit Grid | Sidebar State | Font Scaling |
|---|---|---|---|---|
| $W \ge 1440\text{px}$ (Ultra-Wide/Desktop) | 5 Columns (`repeat(5, 1fr)`) | 2 Columns (`1fr 1fr`) | Expanded (240px) | Full (`22px` KPI) |
| $1100\text{px} \le W < 1440\text{px}$ (Standard Laptop) | 3 Columns (`repeat(3, 1fr)`) | 2 Columns (`1fr 1fr`) | Expanded or Mini Rail | Standard (`20px` KPI) |
| $860\text{px} \le W < 1100\text{px}$ (Compact Laptop / Tablet) | 2 Columns (`repeat(2, 1fr)`) | 1 Column (`1fr` stacked) | Mini Rail (68px) or Drawer | Compact (`18px` KPI) |
| $W < 860\text{px}$ (Mobile) | 1 Column (`1fr`) | 1 Column (`1fr` stacked) | Hidden Drawer (0px) | Mobile (`16px` KPI) |

### 2.3 Mathematical Proof of Zero-Clipping on 1024px Screen
$$\text{Available Width} = W_{\text{viewport}} - W_{\text{sidebar}} - 2 \cdot P_{\text{body}} = 1024 - 240 - 2(14) = 756\text{px}$$
$$\text{KPI Grid (2-column)} = \frac{756 - \text{gap}}{2} = \frac{756 - 12}{2} = 372\text{px per card} > 220\text{px (minimum card requirement)}$$
$$\text{Cockpit 1-Column Stack} = 756\text{px per card} \gg 480\text{px (minimum visual card requirement)}$$
Thus, both the KPI grid and visual cards have surplus margin and are guaranteed zero clipping.

---

## 3. Fast Read & Write Orchestration Architecture

```mermaid
sequenceDiagram
    autonumber
    participant UI as Angular BI Component
    participant Cache as In-Memory State Cache
    participant API as ApiService (RxJS / shareReplay)
    participant Spring as Spring Boot (@Transactional readOnly=true)
    participant PG as PostgreSQL 16 DB

    UI->>Cache: Request Telemetry Metrics (timeGrain, shift)
    alt Cache Hit (TTL < 60s)
        Cache-->>UI: Return Cached Aggregate DTOs (0ms latency)
    else Cache Miss / Manual Sync
        UI->>API: forkJoin(sales, ppd, machines, expenses)
        API->>Spring: GET /api/* with Bearer JWT
        Spring->>PG: Optimized Index Scans (batch_size=50)
        PG-->>Spring: Result Sets
        Spring-->>API: GZIP JSON Response
        API-->>Cache: Store with Timestamp & Active Slicers
        Cache-->>UI: Render View Modes
    end
```

### 3.1 Caching & Change Detection Guardrails
1. **RxJS Hygiene**: Every telemetry observable stream MUST use `.pipe(shareReplay({ bufferSize: 1, refCount: true }))`.
2. **Immutable Filtering**: Slice transformations (Morning, Afternoon, Night, MTD, Q3) MUST operate on pure in-memory projections without triggering repeated network round-trips.
3. **Optimistic UI Updates**: User toggles (e.g., changing time grains or subtabs) MUST switch views in $<16\text{ms}$ (single frame rendering) via pre-calculated local DTO arrays.

---

## 4. Master Autonomous Implementation Checklist

- [ ] **Step 1: CSS Refactor & Invariant Enforcement**
  - Update `analytics.component.css` and `app.component.css`:
    - Set `.powerbi-grid-kpi` to `grid-template-columns: repeat(auto-fit, minmax(210px, 1fr))` on desktop and adaptive columns on laptop.
    - Set `.powerbi-grid-2col` to adapt smoothly between 2 columns ($\ge 1180\text{px}$) and 1 column ($< 1180\text{px}$).
    - Add `min-width: 0`, `overflow: hidden`, and flex-wrap on `.bar-label` to prevent quantitative strings from overflowing.
- [ ] **Step 2: Subtab Ribbon Expansion (7 Tabs)**
  - Add subtabs: `cockpit`, `financial`, `fleet`, `inventory-flow`, `customer-analytics`, `reports`, `embed`.
  - Add corresponding template sections and models with rich, real-time metrics.
- [ ] **Step 3: Verification Script & End-to-End Suite**
  - Execute automated browser tests at 1024px, 1280px, 1366px, and 1920px.
  - Audit all primary ERP navigation tabs to certify data presence and zero blank screens.
- [ ] **Step 4: Commit and Certify**
  - Save all changes with atomic Git commits adhering to repository conventions.
