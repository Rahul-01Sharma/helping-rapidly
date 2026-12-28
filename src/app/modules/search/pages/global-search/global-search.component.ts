import { Component, inject, OnInit, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { GlobalSearchService, SearchGroup, GlobalSearchResult } from '../../../../services/global-search.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [
    CommonModule, MatCardModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, PageHeader
  ],
  template: `
    <div class="page-container" style="padding: 24px; max-width: 1200px; margin: 0 auto;">
      <app-page-header title="Search Results" [subtitle]="'Results for ' + currentQuery()"></app-page-header>
      
      @if (isLoading()) {
        <div style="display: flex; justify-content: center; padding: 40px;">
          <mat-spinner diameter="40"></mat-spinner>
        </div>
      } @else if (searchResults().length === 0) {
        <mat-card style="padding: 40px; text-align: center; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
          <mat-icon style="font-size: 48px; width: 48px; height: 48px; color: #cbd5e1; margin-bottom: 16px;">search_off</mat-icon>
          <h2 style="margin: 0; color: #0F3D66; font-size: 20px;">No results found</h2>
          <p style="color: #64748b; margin-top: 8px;">We couldn't find anything matching "{{currentQuery()}}". Try adjusting your search.</p>
        </mat-card>
      } @else {
        <div class="search-results-grid" style="display: grid; gap: 24px;">
          @for (group of searchResults(); track group.type) {
            <mat-card style="border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); overflow: hidden;">
              <div style="background: #f8fafc; padding: 12px 20px; border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #0F3D66; letter-spacing: 0.05em;">
                {{ group.type }} ({{ group.results.length }})
              </div>
              <div class="results-list" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; padding: 20px;">
                @for (item of group.results; track item.id) {
                  <div class="result-card" (click)="navigate(item)" style="display: flex; align-items: flex-start; gap: 16px; padding: 16px; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; transition: all 0.2s;">
                    <div style="background: #eff6ff; width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                      <mat-icon style="color: #3b82f6;">{{ item.icon }}</mat-icon>
                    </div>
                    <div>
                      <h4 style="margin: 0 0 4px 0; font-weight: 600; color: #0f172a; font-size: 15px;">{{ item.title }}</h4>
                      <p style="margin: 0; color: #64748b; font-size: 13px;">{{ item.subtitle }}</p>
                    </div>
                  </div>
                }
              </div>
            </mat-card>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .result-card:hover {
      border-color: #cbd5e1 !important;
      background: #f8fafc;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.05);
    }
  `]
})
export class GlobalSearchComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private globalSearchService = inject(GlobalSearchService);

  currentQuery = signal('');
  searchResults = signal<SearchGroup[]>([]);
  isLoading = signal(false);
  
  private destroy$ = new Subject<void>();

  ngOnInit() {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(async params => {
      const q = params['q'] || '';
      this.currentQuery.set(q);
      
      if (q) {
        this.isLoading.set(true);
        const results = await this.globalSearchService.searchAll(q, 12); // Get more results for the full page
        this.searchResults.set(results);
        this.isLoading.set(false);
      } else {
        this.searchResults.set([]);
      }
    });
  }

  navigate(item: GlobalSearchResult) {
    this.router.navigateByUrl(item.route);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
