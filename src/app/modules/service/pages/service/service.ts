import { Component, signal, OnInit, inject , computed} from '@angular/core';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';

import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { ServiceItemService, ServiceFilters } from '../../../../services/service.service';
import { ServiceDialog } from '../../dialogs/service-dialog/service-dialog';
import { ServicePreviewDialog } from '../../dialogs/service-preview-dialog/service-preview-dialog';
import { APP_CONFIG } from '../../../../core/config/app.config';
import { ToastService } from '../../../../services/toast.service';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { ServiceTypeService } from '../../../../services/service-type.service';
import { ServiceType } from '../../../../models/service-type.model';
import { firstValueFrom } from 'rxjs';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-service',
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
  templateUrl: './service.html',
  styleUrl: './service.scss',
})
export class ServiceComponent implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private service = inject(ServiceItemService);
  private serviceTypeService = inject(ServiceTypeService);
  isLoadingServiceTypes = signal(false);
  serviceTypesError = signal(false);
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  private dialog = inject(MatDialog);
  private router = inject(Router);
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
      key: 'serviceTypeId',
      label: 'Service Type',
      type: 'select',
      options: [{ label: 'All service types', value: '' }],
    },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'All', value: '' },
        { label: 'Active', value: 'Active' },
        { label: 'Inactive', value: 'Inactive' },
      ],
    },
    ...([
      ['requiresInspection', 'Requires Inspection'],
      ['isInstantBookable', 'Instant Bookable'],
      ['isEmergencyAvailable', 'Emergency Available'],
    ] as const).map(([key, label]): FilterConfig => ({
      key,
      label,
      type: 'select',
      options: [
        { label: 'All', value: '' },
        { label: 'Yes', value: true },
        { label: 'No', value: false },
      ],
    })),
  ];

  statCards = [
    {
      title: 'Total Services',
      value: 0,
      icon: 'build_circle',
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
    this.loadServiceTypes();
    this.loadData();
  }

  async loadServiceTypes(): Promise<void> {
    if (this.isLoadingServiceTypes()) return;
    this.isLoadingServiceTypes.set(true);
    this.serviceTypesError.set(false);
    try {
      const types = new Map<string, ServiceType>();
      let pageNumber = 1;
      let received = 0;
      while (true) {
        // Include inactive types so existing services can still be found.
        const response = await firstValueFrom(this.serviceTypeService.getServiceTypesWithQuery({
          pageNumber, pageSize: 100,
        }));
        if (!response.succeeded || !response.data) throw new Error('Service types unavailable');
        const page = response.data;
        const items = page.data ?? [];
        const previousSize = types.size;
        for (const item of items) types.set(item.id, item);
        received += items.length;
        if (received >= page.totalCount || pageNumber >= page.totalPages) break;
        if (!items.length || types.size === previousSize) throw new Error('Incomplete service types');
        pageNumber++;
      }
      const options = [...types.values()]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(type => ({ label: `${type.name}${type.isActive === false ? ' (Inactive)' : ''}`, value: type.id }));
      this.filterConfig = this.filterConfig.map(filter => filter.key === 'serviceTypeId'
        ? { ...filter, options: [{ label: 'All service types', value: '' }, ...options] }
        : filter);
    } catch {
      this.serviceTypesError.set(true);
    } finally {
      this.isLoadingServiceTypes.set(false);
    }
  }

  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const apiBase = this.config.apiBaseUrl;
    const baseUrl = apiBase.endsWith('/api')
      ? apiBase.slice(0, -4)
      : apiBase.endsWith('/api/')
        ? apiBase.slice(0, -5)
        : apiBase;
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
      {
        columnDef: 'basePrice',
        header: 'Base Price',
        cell: (r: any) => (r.basePrice ? `₹${r.basePrice}` : '0'),
      },
      {
        columnDef: 'duration',
        header: 'Duration',
        cell: (r: any) => `${r.durationMinutes || 0} mins`,
      },
      {
        columnDef: 'instantBook',
        header: 'Instant Book',
        cell: (r: any) => (r.isInstantBookable ? 'Yes' : 'No'),
      },
      {
        columnDef: 'status',
        header: 'Status',
        isBadge: true,
        cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive'),
      },
    ];
  }

  loadData(): void {
    this.isLoading.set(true);

    const query: any = {
      ...this.getRequestFilters(),
      pageSize: this.pageSize(),
      pageNumber: this.pageNumber(),
      stringSearch: this.searchQuery(),
    };
      if (this.sortColumn()) {
        query.sortColumn = this.sortColumn();
        query.sortOrder = this.sortDirection();
      }

    this.service.getServicesWithQuery(query).subscribe({
      next: (res: any) => {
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
      },
      error: (err) => {
        console.error('Failed to load services:', err);
        this.isLoading.set(false);
        this.isCardLoading.set(false);
        // resolve();
      },
    });
  }

  onSearch(q: string) {
    console.log(q);
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.loadData();
  }

  onApplyFilters(filters: Record<string, any>) {
    this.activeCard.set('');
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData();
  }

  onResetFilters() {
    this.searchQuery.set('');
    this.activeCard.set('');
    this.activeFilters.set({});
    this.pageNumber.set(1);
    this.loadData();
  }

  async onStatCardClick(title: string): Promise<void> {
    if (this.activeCard() === title || title.startsWith('Total')) {
      this.activeCard.set('');
    } else {
      this.activeCard.set(title);
    }
    const filters = { ...this.activeFilters() };
    if (this.activeCard()) {
      filters['status'] = this.activeCard();
    } else {
      delete filters['status'];
    }
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.isCardLoading.set(true);

    try {
      await Promise.all([this.loadData(), new Promise((r) => setTimeout(r, 400))]);
    } finally {
      this.isCardLoading.set(false);
    }
  }

  private getRequestFilters(): ServiceFilters {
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
      isActive = panelFilters['status'] === 'Active';
    }
    const booleanFilters: ServiceFilters = {};
    for (const key of ['requiresInspection', 'isInstantBookable', 'isEmergencyAvailable'] as const) {
      // An explicit No must remain false; All must omit the filter entirely.
      if (typeof panelFilters[key] === 'boolean') {
        booleanFilters[key] = panelFilters[key];
      }
    }
    return {
      ...booleanFilters,
      ...(panelFilters['serviceTypeId'] ? { serviceTypeId: panelFilters['serviceTypeId'] } : {}),
      stringSearch: this.searchQuery() || undefined,
      slug: panelFilters['slug'] || undefined,
      description: panelFilters['description'] || undefined,
      displayOrder: panelFilters['displayOrder'] || undefined,
      isActive,
    };
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.service.exportExcel(this.getRequestFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.service.exportPdf(this.getRequestFilters()).subscribe({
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
    const filters = { ...this.activeFilters() };
    delete filters['status'];
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.loadData();
  }

  onAddNew(): void {
    const dialogRef = this.dialog.open(ServiceDialog, {
      width: '700px', // Wider because of more fields
      data: {},
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.createService(result).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success(res.messages?.join(', ') || 'Service created successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to create service');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error creating service',
            );
          },
        });
      }
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(ServiceDialog, {
      width: '1000px',
      maxWidth: '95vw',
      data: { serviceItem: row },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.updateService(row.id, result).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success('Service updated successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to update service');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error updating service',
            );
          },
        });
      }
    });
  }

  onDelete(row: any): void {
    if (confirm(`Are you sure you want to delete ${row.name}?`)) {
      this.service.deleteService(row.id).subscribe({
        next: (res) => {
          if (res.succeeded) {
            this.loadData();
            this.toast.success(res.messages?.join(', ') || 'Service deleted successfully.');
          } else {
            this.toast.error(res.messages?.join(', ') || 'Failed to delete service');
          }
        },
        error: (err) => {
          this.toast.error(
            err.error?.messages?.join(', ') || err.message || 'Error deleting service',
          );
        },
      });
    }
  }

  onView(row: any): void {
    this.dialog.open(ServicePreviewDialog, {
      width: '880px',
      maxWidth: 'calc(100vw - 32px)',
      maxHeight: 'calc(100dvh - 32px)',
      data: { serviceItem: row },
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
