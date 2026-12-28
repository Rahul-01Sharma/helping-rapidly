import { Component, signal, OnInit, inject , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';

import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { SubCategoryFilters, SubCategoryService } from '../../../../services/sub-category.service';
import { SubCategoryDialog } from '../../dialogs/sub-category-dialog/sub-category-dialog';
import { APP_CONFIG } from '../../../../core/config/app.config';
import { ToastService } from '../../../../services/toast.service';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { forkJoin } from 'rxjs';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-sub-category',
  standalone: true,
  imports: [
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    PageHeader,
    SearchBar,
    DataTable,
    StatCard,
    FilterPanel,
  ],
  templateUrl: './sub-category.html',
  styleUrl: './sub-category.scss',
})
export class SubCategoryComponent implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private service = inject(SubCategoryService);
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  private config = inject(APP_CONFIG);

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  searchQuery = signal('');
  isLoading = signal(false);
  isCardLoading = signal(false);
  activeCard = signal<string>('');
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  filterConfig: FilterConfig[] = [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ],
    },
  ];

  onApplyFilters(filters: any) {
    this.activeCard.set('');
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData();
  }

  onResetFilters() {
    this.activeCard.set('');
    this.searchQuery.set('');
    this.activeFilters.set({});
    this.activeCard.set('');
    this.pageNumber.set(1);
    this.loadData();
  }

  statCards = [
    {
      title: 'Total Sub Categories',
      value: 0,
      icon: 'category',
      change: 0,
      color: 'customers' as const,
    },
    { title: 'Active', value: 0, icon: 'check_circle', change: 0, color: 'workers' as const },
    { title: 'Inactive', value: 0, icon: 'cancel', change: 0, color: 'complaints' as const },
  ];

  columns: TableColumn[] = [];

  data = signal<any[]>([]);

  ngOnInit(): void {
    this.initColumns();
    this.loadData();
  }

  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const apiBase = this.config.apiBaseUrl;
    const baseUrl = apiBase.replace(/\/api\/?$/, '');
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  private initColumns(): void {
    this.columns = [
      {
        columnDef: 'iconUrl',
        header: 'Icon',
        isImage: true,
        cell: (r: any) => (r.iconUrl ? this.resolveImageUrl(r.iconUrl) : ''),
      },
      { columnDef: 'name', header: 'Name', cell: (r: any) => r.name },
      { columnDef: 'slug', header: 'Slug', cell: (r: any) => r.slug },
      { columnDef: 'description', header: 'Description', cell: (r: any) => (!r.description ? '�' : r.description.length > 40 ? r.description.substring(0, 40) + '...' : r.description), tooltip: (r: any) => (r.description?.length > 40 ? r.description : '') },
      { columnDef: 'displayOrder', header: 'Display Order', cell: (r: any) => r.displayOrder },
      {
        columnDef: 'status',
        header: 'Status',
        isBadge: true,
        cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive'),
      },
    ];
  }

  loadData(): Promise<void> {
    return new Promise((resolve) => {
      this.isLoading.set(true);

      const query: any = {
        pageSize: this.pageSize(),
        pageNumber: this.pageNumber(),
        stringSearch: this.searchQuery(),
      };
      if (this.sortColumn()) {
        query.sortColumn = this.sortColumn();
        query.sortOrder = this.sortDirection();
      }

      const currentCard = this.activeCard();
      if (currentCard === 'Active') {
        query.isActive = true;
      } else if (currentCard === 'Inactive') {
        query.isActive = false;
      }

      const panelFilters = this.activeFilters();
      if (panelFilters['status']) {
        query.isActive = panelFilters['status'] === 'active';
      }

      this.service.getSubCategoriesWithQuery(query).subscribe({
        next: (res) => {
          if (res.succeeded && res.data) {
            const items = res.data.data ?? [];
            this.data.set(items);
            this.totalCount.set(res.data.totalCount);
            this.loadStats();
          } else {
            this.toast.error(res.messages?.join(', ') || 'Failed to load sub categories.');
          }
          this.isLoading.set(false);
          this.isCardLoading.set(false);
          resolve();
        },
        error: (err) => {
          console.error('Failed to load sub categories:', err);
          this.toast.error('Failed to load sub categories. Please try again.');
          this.isLoading.set(false);
          this.isCardLoading.set(false);
          resolve();
        },
      });
    });
  }

  onSearch(q: string) {
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.loadData();
  }

  private loadStats(): void {
    // Use server totals, not the rows on the current page. Cards describe the full catalog.
    forkJoin([
      this.service.getSubCategoriesWithQuery({ pageNumber: 1, pageSize: 1 }),
      this.service.getSubCategoriesWithQuery({ pageNumber: 1, pageSize: 1, isActive: true }),
      this.service.getSubCategoriesWithQuery({ pageNumber: 1, pageSize: 1, isActive: false }),
    ]).subscribe({
      next: (results) => {
        if (results.every((result) => result.succeeded && result.data)) {
          this.statCards = this.statCards.map((card, index) => ({
            ...card, value: results[index].data.totalCount,
          }));
        }
      },
      error: () => this.toast.error('Unable to refresh sub category totals.'),
    });
  }

  async onStatCardClick(title: string): Promise<void> {
    this.activeFilters.set({});
    if (this.activeCard() === title || title.startsWith('Total')) {
      this.activeCard.set('');
    } else {
      this.activeCard.set(title);
    }
    this.pageNumber.set(1);
    this.isCardLoading.set(true);

    try {
      await Promise.all([this.loadData(), new Promise((r) => setTimeout(r, 400))]);
    } finally {
      this.isCardLoading.set(false);
    }
  }

  private getExportFilters(): SubCategoryFilters {
    const panelFilters = this.activeFilters();
    let isActive: boolean | undefined;

    if (this.activeCard() === 'Active') {
      isActive = true;
    } else if (this.activeCard() === 'Inactive') {
      isActive = false;
    }

    // The filter panel stores the selected value under `status`.
    // Keep the same precedence as loadData(): panel selection overrides stat card.
    if (panelFilters['status']) {
      isActive = panelFilters['status'] === 'active';
    }

    return {
      stringSearch: this.searchQuery() || undefined,
      slug: panelFilters['slug'] || undefined,
      description: panelFilters['description'] || undefined,
      displayOrder: panelFilters['displayOrder'] || undefined,
      isActive,
    };
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.service.exportExcel(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.service.exportPdf(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingPdf.set(false);
        this.toast.success('PDF exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingPdf),
    });
  }

  private handleExportError(err: any, loadingSignal: ReturnType<typeof signal<boolean>>): void {
    loadingSignal.set(false);
    if (err.error instanceof Blob && err.error.type === 'application/json') {
      err.error.text().then((text: string) => {
        try {
          const parsed = JSON.parse(text);
          this.toast.error(parsed.messages?.join(', ') || 'Export failed.');
        } catch {
          this.toast.error('Export failed.');
        }
      });
    } else {
      this.toast.error(err.message || 'Export failed.');
    }
  }

  resetStatFilter(): void {
    this.activeCard.set('');
    this.pageNumber.set(1);
    this.loadData();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.loadData();
  }

  onAddNew(): void {
    const dialogRef = this.dialog.open(SubCategoryDialog, {
      width: '500px',
      data: {},
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.createSubCategory(result).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success(res.messages?.join(', ') || 'Sub Category created successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to create sub category');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error creating sub category',
            );
          },
        });
      }
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(SubCategoryDialog, {
      width: '500px',
      data: { subCategory: row },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.updateSubCategory(row.id, result).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success('Sub Category updated successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to update sub category');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error updating sub category',
            );
          },
        });
      }
    });
  }

  onDelete(row: any): void {
    if (confirm(`Are you sure you want to delete ${row.name}?`)) {
      this.service.deleteSubCategory(row.id).subscribe({
        next: (res) => {
          if (res.succeeded) {
            this.loadData();
            this.toast.success(res.messages?.join(', ') || 'Sub Category deleted successfully.');
          } else {
            this.toast.error(res.messages?.join(', ') || 'Failed to delete sub category');
          }
        },
        error: (err) => {
          this.toast.error(
            err.error?.messages?.join(', ') || err.message || 'Error deleting sub category',
          );
        },
      });
    }
  }

  onView(row: any): void {
    this.dialog.open(SubCategoryDialog, {
      width: '500px',
      maxWidth: '95vw',
      data: { subCategory: row, isViewMode: true },
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
