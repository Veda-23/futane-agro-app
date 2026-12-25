import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Lightweight, zero-dependency reusable skeleton loader matching Futane Agro ERP layouts.
 * Supports `table`, `cards`, `kpis`, and `lines` variants and respects `prefers-reduced-motion`.
 */
@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="sk-wrapper" role="status" aria-busy="true" [attr.aria-label]="ariaLabel">
      <!-- KPI Cards Skeleton -->
      <div *ngIf="variant === 'kpis'" class="sk-kpi-grid">
        <div *ngFor="let i of items(count || 4)" class="sk-kpi-card">
          <div class="sk-bar sk-w-40 sk-h-12"></div>
          <div class="sk-bar sk-w-65 sk-h-24"></div>
          <div class="sk-bar sk-w-30 sk-h-10"></div>
        </div>
      </div>

      <!-- Table Rows Skeleton -->
      <div *ngIf="variant === 'table'" class="sk-table-card">
        <div class="sk-table-head">
          <div *ngFor="let c of items(columns || 5)" class="sk-bar sk-h-12"></div>
        </div>
        <div *ngFor="let r of items(count || 6)" class="sk-table-row">
          <div *ngFor="let c of items(columns || 5)" class="sk-bar sk-h-14"></div>
        </div>
      </div>

      <!-- Card Grid Skeleton -->
      <div *ngIf="variant === 'cards'" class="sk-card-grid">
        <div *ngFor="let i of items(count || 3)" class="sk-card">
          <div class="sk-bar sk-w-50 sk-h-16"></div>
          <div class="sk-bar sk-w-100 sk-h-12"></div>
          <div class="sk-bar sk-w-75 sk-h-12"></div>
        </div>
      </div>

      <!-- Text Lines Skeleton -->
      <div *ngIf="variant === 'lines'" class="sk-lines">
        <div *ngFor="let i of items(count || 4)" class="sk-bar sk-h-14" [class.sk-w-75]="i === (count || 4) - 1"></div>
      </div>

      <span class="visually-hidden">{{ ariaLabel }}</span>
    </div>
  `,
  styles: [`
    .sk-wrapper {
      width: 100%;
    }
    .sk-bar {
      height: 14px;
      border-radius: 6px;
      background: linear-gradient(90deg, rgba(148, 163, 184, 0.16) 25%, rgba(148, 163, 184, 0.28) 50%, rgba(148, 163, 184, 0.16) 75%);
      background-size: 200% 100%;
      animation: sk-shimmer 1.35s ease-in-out infinite;
    }
    .sk-w-30 { width: 30%; }
    .sk-w-40 { width: 40%; }
    .sk-w-50 { width: 50%; }
    .sk-w-65 { width: 65%; }
    .sk-w-75 { width: 75%; }
    .sk-w-100 { width: 100%; }
    .sk-h-10 { height: 10px; }
    .sk-h-12 { height: 12px; }
    .sk-h-14 { height: 14px; }
    .sk-h-16 { height: 16px; }
    .sk-h-24 { height: 24px; }

    .sk-kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
    }
    .sk-kpi-card, .sk-card, .sk-table-card {
      background: var(--bg-card, #ffffff);
      border: 1px solid var(--border-card, #e2e8f0);
      border-radius: 12px;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .sk-card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1rem;
    }
    .sk-table-head, .sk-table-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(60px, 1fr));
      gap: 0.75rem;
      padding: 0.45rem 0;
    }
    .sk-table-head {
      border-bottom: 1px solid var(--border-card, #e2e8f0);
      padding-bottom: 0.7rem;
    }
    .sk-lines {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    @keyframes sk-shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .sk-bar {
        animation: none;
        background: rgba(148, 163, 184, 0.22);
      }
    }
  `]
})
export class SkeletonLoaderComponent {
  @Input() variant: 'table' | 'cards' | 'kpis' | 'lines' = 'table';
  @Input() count = 5;
  @Input() columns = 5;
  @Input() ariaLabel = 'Loading content...';

  items(length: number): number[] {
    return Array.from({ length: Math.max(1, length) }, (_, i) => i);
  }
}
