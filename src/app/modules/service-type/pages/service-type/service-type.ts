import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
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
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { ServiceTypeFilters, ServiceTypeService } from '../../../../services/service-type.service';
import { ServiceTypeDialog } from '../../dialogs/service-type-dialog/service-type-dialog';
import { APP_CONFIG } from '../../../../core/config/app.config';
import { ToastService } from '../../../../services/toast.service';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-service-type',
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
  templateUrl: './service-type.html',
  styleUrl: './service-type.scss',
})
export class ServiceTypeComponent implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private service = inject(ServiceTypeService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  private config = inject(APP_CONFIG);

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  searchQuery = signal('');
  isLoading = signal(false);
  isCardLoading = signal(false);
  activeCard = signal<string>('');

  filterConfig: FilterConfig[] = [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'All Statuses', value: '' },
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ],
    },
  ];
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  statCards = [
    {
      title: 'Total Service Types',
      value: 0,
      icon: 'list_alt',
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
        columnDef: 'imageUrl',
        header: 'Image',
        isImage: true,
        cell: (r: any) => (r.imageUrl ? this.resolveImageUrl(r.imageUrl) : ''),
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

      this.service.getServiceTypesWithQuery(query).subscribe({
        next: (res) => {
          if (res.succeeded && res.data) {
            const items = res.data.data ?? [];
            this.data.set(items);
            this.totalCount.set(res.data.totalCount);
            this.statCards = [
              { ...this.statCards[0], value: res.data.totalCount ?? items.length },
              { ...this.statCards[1], value: items.filter((item: any) => item.isActive).length },
              { ...this.statCards[2], value: items.filter((item: any) => !item.isActive).length },
            ];
          }
          this.isLoading.set(false);
          this.isCardLoading.set(false);
          resolve();
        },
        error: (err) => {
          console.error('Failed to load service types:', err);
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

  onApplyFilters(filters: Record<string, any>) {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData();
  }

  onResetFilters() {
    this.activeCard.set('');
    this.searchQuery.set('');
    this.activeFilters.set({});
    this.pageNumber.set(1);
    this.loadData();
  }

  async onStatCardClick(title: string): Promise<void> {
    if (this.activeCard() === title) {
      this.activeCard.set('');
    } else {
      this.activeCard.set(title);
    }
    if (this.pageNumber) this.pageNumber.set(1);
    this.isCardLoading.set(true);
    try {
      await Promise.all([this.loadData(), new Promise((r) => setTimeout(r, 400))]);
    } finally {
      this.isCardLoading.set(false);
    }
  }
  private getExportFilters(): ServiceTypeFilters {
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
    const dialogRef = this.dialog.open(ServiceTypeDialog, {
      width: '500px',
      data: {},
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.createServiceType(result).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success(res.messages?.join(', ') || 'Service Type created successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to create service type');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error creating service type',
            );
          },
        });
      }
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(ServiceTypeDialog, {
      width: '500px',
      data: { serviceType: row },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.updateServiceType(row.id, result).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success('Service Type updated successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to update service type');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error updating service type',
            );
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
        this.service.deleteServiceType(row.id).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success(res.messages?.join(', ') || 'Service Type deleted successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to delete service type');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error deleting service type',
            );
          },
        });
      }
    });
  }

  onView(row: any): void {
    const dialogRef = this.dialog.open(ServiceTypeDialog, {
      width: '500px',
      maxWidth: '95vw',
      data: { serviceType: row, isViewMode: true },
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
