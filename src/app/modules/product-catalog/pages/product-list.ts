import { FilterPanel, FilterConfig } from '../../../shared/components/filter-panel/filter-panel';
import { SearchBar } from '../../../shared/components/search-bar/search-bar';
import { DeleteDialog } from '../../../shared/dialogs/delete-dialog/delete-dialog';
import { Component, signal, OnInit, inject , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';

import { PageHeader } from '../../../shared/components/page-header/page-header';
import { DataTable, TableColumn } from '../../../shared/tables/data-table/data-table';
import { sortRows } from '../../../shared/utils/table-sort.util';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { APP_CONFIG } from '../../../core/config/app.config';
import { ProductCatalogService, ProductsFilters } from '../services/product-catalog';
import { ProductDialog } from '../dialogs/product-dialog';
import { InactiveProductsDialog } from '../dialogs/inactive-products-dialog/inactive-products-dialog';
import { ToastService } from '../../../services/toast.service';
import { StatusColorUtil } from '../../../shared/utils/status-color.util';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    FormsModule,
    PageHeader,
    DataTable,
    StatCard, FilterPanel, SearchBar,
  ],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  isFiltersExpanded = signal(false);
  toggleFilters() {
    this.isFiltersExpanded.set(!this.isFiltersExpanded());
  }

  private service = inject(ProductCatalogService);
  private dialog = inject(MatDialog);
  private config = inject(APP_CONFIG);
  private toast = inject(ToastService);

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  isLoading = signal(false);
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== ''; });

  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  // Layout features
  selectedCard = signal<string>('');
  cardClickLoading = signal(false);

  searchQuery = signal('');
  private loadVersion = 0;
  filterConfig: FilterConfig[] = [
    { key: 'isActive', label: 'Status', type: 'select', options: [
      { label: 'All Statuses', value: '' }, { label: 'Active', value: true }, { label: 'Inactive', value: false }
    ] },
    { key: 'serviceCategoryId', label: 'Service Category', type: 'select', options: [] }
  ];

  rawProducts = signal<any[]>([]);

  statCards = [
    {
      title: 'Total Products',
      value: 0,
      icon: 'inventory_2',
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
      { columnDef: 'serviceCategoryName', header: 'Service Category', cell: r => r.serviceCategoryName || 'Not provided' },
      { columnDef: 'name', header: 'Name', cell: (r: any) => r.name },
      { columnDef: 'partNumber', header: 'Part Number', cell: (r: any) => r.partNumber },
      { columnDef: 'unitOfMeasure', header: 'Unit', cell: (r: any) => r.unitOfMeasure },
      { columnDef: 'unitPrice', header: 'Price', cell: (r: any) => `₹${r.unitPrice}` },
      {
        columnDef: 'status',
        header: 'Status',
        isBadge: true,
        cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive'),
      },
    ];
  }

  async loadData(): Promise<void> {
    const version = ++this.loadVersion;
    this.isLoading.set(true);
    try {
      const products = await this.service.getAllForFiltering();
      if (version !== this.loadVersion) return;
      this.rawProducts.set(products);
      const categories = new Map<string, string>();
      for (const p of products as any[]) {
        if (p.serviceCategoryId) categories.set(p.serviceCategoryId, p.serviceCategoryName || 'Unnamed category');
      }
      this.filterConfig = this.filterConfig.map(filter => filter.key !== 'serviceCategoryId' ? filter : {
        ...filter, options: [{ label: 'All Categories', value: '' },
          ...[...categories].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))]
      });
      this.applyLocalFilters();
    } catch {
      if (version !== this.loadVersion) return;
      this.rawProducts.set([]);
      this.applyLocalFilters();
      this.toast.error('Unable to load the complete product list. Please retry.');
    } finally {
      if (version === this.loadVersion) this.isLoading.set(false);
    }
  }

  private buildFilters(): ProductsFilters {
    const f = this.activeFilters();
    return {
      stringSearch: this.searchQuery().trim(),
      ...(typeof f['isActive'] === 'boolean' ? { isActive: f['isActive'] } : {}),
      ...(f['serviceCategoryId'] ? { serviceCategoryId: f['serviceCategoryId'] } : {})
    };
  }

  onExportExcel(): void {
    if (this.isExportingExcel()) return;
    this.isExportingExcel.set(true);
    this.service.exportExcel(this.buildFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => {
        console.error('Excel export failed:', err);
        this.isExportingExcel.set(false);
        this.toast.error(err.message || 'Excel export failed.');
      },
    });
  }

  onExportPdf(): void {
    if (this.isExportingPdf()) return;
    this.isExportingPdf.set(true);
    this.service.exportPdf(this.buildFilters()).subscribe({
      next: () => {
        this.isExportingPdf.set(false);
        this.toast.success('PDF exported successfully.');
      },
      error: (err) => {
        console.error('PDF export failed:', err);
        this.isExportingPdf.set(false);
        this.toast.error(err.message || 'PDF export failed.');
      },
    });
  }

  applyLocalFilters(): void {
    let items = [...this.rawProducts()];

    // Compute original stat card counts from the full dataset
    this.statCards[0].value = items.length;
    this.statCards[1].value = items.filter((p) => p.isActive).length;
    this.statCards[2].value = items.filter((p) => !p.isActive).length;

    const filters = this.buildFilters();
    if (filters.isActive !== undefined) items = items.filter(p => p.isActive === filters.isActive);
    if (filters.serviceCategoryId) items = items.filter(p => p.serviceCategoryId === filters.serviceCategoryId);
    const search = (filters.stringSearch || '').toLowerCase();
    if (search) items = items.filter(p => ['name', 'partNumber', 'qrCode'].some(key =>
      String(p[key] ?? '').toLowerCase().includes(search)));
    this.totalCount.set(items.length);
    this.pageNumber.set(Math.min(this.pageNumber(), Math.max(1, Math.ceil(items.length / this.pageSize()))));
    const offset = (this.pageNumber() - 1) * this.pageSize();
    items = sortRows(items, this.columns, this.sortColumn(), this.sortDirection());
    this.data.set(items.slice(offset, offset + this.pageSize()));
  }

  onFilterApply(filters: Record<string, any>): void {
    this.activeFilters.set({
      ...(typeof filters['isActive'] === 'boolean' ? { isActive: filters['isActive'] } : {}),
      ...(filters['serviceCategoryId'] ? { serviceCategoryId: filters['serviceCategoryId'] } : {})
    });
    this.selectedCard.set('');
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  onFilterReset(): void { this.onFilterApply({}); }
  resetSelection(): void { this.onFilterReset(); }
  onCardClick(title: string): void {
    if (title === 'Inactive') {
      this.openInactiveProducts();
    } else {
      this.onStatCardClick(title);
    }
  }

  isCardActive(title: string): boolean {
    const isActive = this.activeFilters()['isActive'];
    return title === 'Active' && isActive === true;
  }

  openInactiveProducts(): void {
    this.dialog
      .open(InactiveProductsDialog, {
        width: '640px',
        maxWidth: '95vw',
        autoFocus: false,
        data: {
          products: this.rawProducts().filter((p) => !p.isActive),
          resolveImageUrl: (url: string | null | undefined) => this.resolveImageUrl(url),
        },
      })
      .afterClosed()
      .subscribe((changed) => {
        if (changed) this.loadData();
      });
  }

  onStatCardClick(title: string): void {
    this.onFilterApply(title === 'Active' || title === 'Inactive' ? { ...this.activeFilters(), isActive: title === 'Active' } : {});
  }
  onSearch(search: string): void {
    this.searchQuery.set(search);
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.applyLocalFilters();
  }

  onAddNew(): void {
    const dialogRef = this.dialog.open(ProductDialog, {
      width: '600px',
      data: {},
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.createProduct(result).subscribe({
          next: (res: any) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success(res.messages?.join(', ') || 'Product created successfully');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to create product');
            }
          },
          error: (err: any) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error creating product',
            );
          },
        });
      }
    });
  }

  onView(row: any): void {
    this.dialog.open(ProductDialog, {
      width: '600px',
      data: { product: row, isViewMode: true },
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(ProductDialog, {
      width: '600px',
      data: { product: row },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.updateProduct({ ...result, id: row.id }).subscribe({
          next: (res: any) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success(res.messages?.join(', ') || 'Product updated successfully');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to update product');
            }
          },
          error: (err: any) => {
            console.error('Product update failed', err); // HTTP errors are toasted by the interceptor.
          },
        });
      }
    });
  }

  onDelete(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Record',
        message: `Are you sure you want to delete ${row.name}?`,
        itemName: `${row.name}`,
      },
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
        this.service.deleteProduct(row.id).subscribe({
          next: (res: any) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success(res.messages?.join(', ') || 'Product deleted successfully');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to delete product');
            }
          },
          error: (err: any) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error deleting product',
            );
          },
        });
      }
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort.
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

}
