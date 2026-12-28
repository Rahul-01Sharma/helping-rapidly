import { mapStatus } from '../../../../shared/utils/status-filter.util';
import { Component, signal, inject, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { PageEvent } from '@angular/material/paginator';
import { SortDirection } from '@angular/material/sort';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { RefundApiService } from '../../../../services/api-services';
import { ToastService } from '../../../../services/toast.service';
import { RefundDetailDialog } from '../../dialogs/refund-detail-dialog';

@Component({
  selector: 'app-refund-management',
  standalone: true,
  imports: [
    CommonModule, MatCardModule, MatIconModule, MatButtonModule, MatDialogModule,
    MatSnackBarModule, MatChipsModule,
    PageHeader, DataTable, StatCard, FilterPanel, SearchBar
  ],
  templateUrl: './refund-management.html',
  styleUrl: './refund-management.scss',
})
export class RefundManagement implements OnInit {
  private refundService = inject(RefundApiService);
  private dialog = inject(MatDialog);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  @ViewChild(DataTable) dataTable!: DataTable;

  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);
  data = signal<any[]>([]);

  activeFilters = signal<Record<string, any>>({});
  sortColumn = signal<string>('');
  sortDirection = signal<SortDirection>('');

  stats = signal({
    totalRefunds: 0,
    processedAmount: 0,
    completedCount: 0,
    pendingCount: 0,
    failedCount: 0,
  });

  filterConfig: FilterConfig[] = [
    { key: 'status', label: 'Status', type: 'select', multiple: true, options: [
      { label: 'Initiated', value: '0' },
      { label: 'Processed', value: '1' },
      { label: 'Failed', value: '2' },
      { label: 'Cancelled', value: '3' },
    ] },
    { key: 'refundType', label: 'Refund Type', type: 'select', multiple: true, options: [
      { label: 'Full', value: '0' },
      { label: 'Partial', value: '1' },
    ] },
    { key: 'startDate', label: 'Start Date', type: 'date' },
    { key: 'endDate', label: 'End Date', type: 'date' },
  ];

  columns: TableColumn[] = [
    { columnDef: 'bookingNumber', header: 'Booking #', cell: (r: any) => r.bookingNumber || '—', sortable: true },
    { columnDef: 'customerName', header: 'Customer', cell: (r: any) => r.customerName || '—', sortable: true },
    { columnDef: 'refundAmount', header: 'Amount', cell: (r: any) => '₹' + (r.refundAmount || 0).toLocaleString(), sortable: true },
    { columnDef: 'refundType', header: 'Type', cell: (r: any) => r.refundType || '—', sortable: true },
    { columnDef: 'refundReason', header: 'Reason', cell: (r: any) => (r.refundReason || '—').substring(0, 40) + ((r.refundReason || '').length > 40 ? '...' : '') },
    { columnDef: 'status', header: 'Status', cell: (r: any) => r.status || '—', sortable: true },
    { columnDef: 'initiatedByName', header: 'Initiated By', cell: (r: any) => r.initiatedByName || '—' },
    { columnDef: 'createdOn', header: 'Date', cell: (r: any) => r.createdOn ? new Date(r.createdOn).toLocaleDateString() : '—', sortable: true },
    { columnDef: 'gatewayRefundId', header: 'Gateway ID', cell: (r: any) => r.gatewayRefundId || '—' },
  ];

  ngOnInit(): void {
    this.initialSearch = this.route.snapshot.queryParamMap.get('search') ?? '';
    this.route.queryParams.subscribe(params => {
      this.activeFilters.set(params);
      this.pageNumber.set(params['page'] ? parseInt(params['page'], 10) : 1);
      this.pageSize.set(params['size'] ? parseInt(params['size'], 10) : 10);
      this.sortColumn.set(params['sortBy'] || '');
      this.sortDirection.set(params['sortDirection'] || '');
      this.loadData();
    });
  }

  async loadData(): Promise<void> {
    this.isLoading.set(true);
    try {
      const active = this.activeFilters();
      const query: any = {
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
        stringSearch: active['search'] || undefined,
        sortColumn: this.sortColumn() || undefined,
        sortOrder: this.sortDirection() || undefined,
      };
      if (this.sortColumn()) {
        query.sortColumn = this.sortColumn();
        query.sortOrder = this.sortDirection();
      }

      // Parse dates safely
      if (active['startDate']) {
        const d = new Date(active['startDate']);
        if (!isNaN(d.getTime())) query.startDate = d.toISOString();
      }
      if (active['endDate']) {
        const d = new Date(active['endDate']);
        if (!isNaN(d.getTime())) query.endDate = d.toISOString();
      }

      if (active['status'] !== undefined && active['status'] !== '') {
        query.status = mapStatus(active['status'], value => parseInt(value, 10));
      }
      if (active['refundType'] !== undefined && active['refundType'] !== '') {
        query.refundType = mapStatus(active['refundType'], value => parseInt(value, 10));
      }

      await this.refundService.getRefunds(query);
      this.data.set(this.refundService.items() as any[]);
      this.totalCount.set(this.refundService.totalCount());
      this.calculateStats();
    } catch {
      this.data.set([]);
      this.totalCount.set(0);
    } finally {
      this.isLoading.set(false);
    }
  }

  private calculateStats(): void {
    const items = this.data();
    this.stats.set({
      totalRefunds: items.reduce((sum, r) => sum + (r.refundAmount || 0), 0),
      processedAmount: items
        .filter(r => r.status === 'Processed')
        .reduce((sum, r) => sum + (r.refundAmount || 0), 0),
      completedCount: items.filter(r => r.status === 'Processed').length,
      pendingCount: items.filter(r => r.status === 'Initiated').length,
      failedCount: items.filter(r => r.status === 'Failed').length,
    });
  }

  onFilterApply(filters: Record<string, any>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...filters, page: 1, size: this.pageSize(), sortBy: this.sortColumn() || undefined, sortDirection: this.sortDirection() || undefined },
    });
  }

  /** Search text shown in the search bar on first load (restored from the URL). */
  initialSearch = '';
  private searchTimer?: ReturnType<typeof setTimeout>;

  /** Debounced search: stored in the URL as ?search=, which loadData() already reads. */
  onSearch(term: string): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { search: term.trim() || null, page: 1 },
        queryParamsHandling: 'merge',
      });
    }, 300);
  }

  onFilterReset(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: 1, size: this.pageSize(), search: this.activeFilters()['search'] || undefined },
    });
  }

  onPageChange(event: PageEvent): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: event.pageIndex + 1, size: event.pageSize },
      queryParamsHandling: 'merge',
    });
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'Processed': return 'accent';
      case 'Initiated': return 'primary';
      case 'Failed': return 'warn';
      case 'Cancelled': return '';
      default: return '';
    }
  }

  async onProcessRetry(row: any): Promise<void> {
    if (row.status !== 'Failed') {
      this.toast.error('Only failed refunds can be retried');
      return;
    }

    try {
      this.toast.info('Processing refund retry...');
      await this.refundService.processRetry(row.id);
      this.toast.success('Refund retry initiated successfully');
      this.loadData();
    } catch {
      this.toast.error('Failed to retry refund');
    }
  }

  onView(row: any): void {
    this.dialog.open(RefundDetailDialog, {
      width: '600px',
      data: { refundId: row.id }
    });
  }

  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'retry') {
      this.onProcessRetry(event.row);
    }
  }

  onSortChange(event: { active: string; direction: string }): void {
    const direction = (event.direction === '' ? '' : event.direction) as SortDirection;
    this.sortColumn.set(direction ? event.active : '');
    this.sortDirection.set(direction);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        ...this.activeFilters(),
        page: 1,
        size: this.pageSize(),
        sortBy: direction ? event.active : undefined,
        sortDirection: direction || undefined,
      },
    });
  }
}
