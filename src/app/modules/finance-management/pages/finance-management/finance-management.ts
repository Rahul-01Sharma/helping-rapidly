import { FinanceDashboard } from '../../../../models/finance-dashboard.model';
import { mapStatus } from '../../../../shared/utils/status-filter.util';
import { Component, signal, inject, OnInit, ViewChild , computed} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { SortDirection } from '@angular/material/sort';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { RefundApiService } from '../../../../services/api-services';
import { FinanceFilters, FinanceService } from '../../../../services/api-services';
import { FinanceFormDialog } from '../../dialogs/finance-form-dialog';
import { FinanceDetailDialog } from '../../dialogs/finance-detail-dialog';
import { RefundDialog } from '../../dialogs/refund-dialog';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { ToastService } from '../../../../services/toast.service';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-finance-management',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatSnackBarModule,
    PageHeader,
    DataTable,
    StatCard,
    FilterPanel,
    SearchBar,
  ],
  templateUrl: './finance-management.html',
  styleUrl: './finance-management.scss',
})
export class FinanceManagement implements OnInit {
  private financeService = inject(FinanceService);
  private refundService = inject(RefundApiService);
  private dialog = inject(MatDialog);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toastService = inject(ToastService);
  private toast = inject(ToastService);

  @ViewChild(DataTable) dataTable!: DataTable;

  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);
  data = signal<any[]>([]);
  searchQuery = signal('');

  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== ''; });

  selectedCard = signal<string>('');
  sortColumn = signal<string>('');
  sortDirection = signal<SortDirection>('');

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  filterConfig: FilterConfig[] = [
    {
      key: 'category',
      label: 'Category',
      type: 'select', multiple: true,
      options: [
        { label: 'Booking Payment', value: 'Booking Payment' },
        { label: 'Worker Payout', value: 'Worker Payout' },
        { label: 'Office Rent', value: 'Office Rent' },
        { label: 'Marketing', value: 'Marketing' },
        { label: 'Software License', value: 'Software License' },
        { label: 'Other', value: 'Other' },
      ],
    },
    {
      key: 'status',
      label: 'Status',
      type: 'select', multiple: true,
      options: [
        { label: 'Paid', value: 'Paid' },
        { label: 'Pending', value: 'Pending' },
        { label: 'Failed', value: 'Failed' },
        { label: 'Outstanding', value: 'Outstanding' },
      ],
    },
    {
      key: 'paymentMethod',
      label: 'Payment Method',
      type: 'select', multiple: true,
      options: [
        { label: 'UPI', value: 'UPI' },
        { label: 'Card', value: 'Card' },
        { label: 'Cash', value: 'Cash' },
        { label: 'Net Banking', value: 'Net Banking' },
      ],
    },
    { key: 'startDate', label: 'Start Date', type: 'date' },
    { key: 'endDate', label: 'End Date', type: 'date' },
  ];

  dashboardStats = signal<FinanceDashboard | null>(null);
  dashboardError = signal(false);

  columns: TableColumn[] = [
    { columnDef: 'bookingNumber', header: 'Booking #', cell: (r: any) => r.bookingNumber || '—', sortable: true },
    { columnDef: 'type', header: 'Type', cell: (r: any) => r.type || '—', sortable: true },
    { columnDef: 'category', header: 'Category', cell: (r: any) => r.category || '—', sortable: true },
    { columnDef: 'serviceName', header: 'Service', cell: (r: any) => r.serviceName || '—', sortable: true },
    { columnDef: 'customerName', header: 'Party Name', cell: (r: any) => r.customerName || '—', sortable: true },
    { columnDef: 'amount', header: 'Amount', cell: (r: any) => '₹' + (r.amount || 0).toLocaleString('en-IN'), sortable: true },
    { columnDef: 'createdOn', header: 'Date', cell: (r: any) => r.createdOn ? new Date(r.createdOn).toLocaleDateString('en-IN') : '—', sortable: true },
    { columnDef: 'paymentMethod', header: 'Method', cell: (r: any) => r.paymentMethod || '—', sortable: true },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.status), sortable: true },
  ];

  ngOnInit(): void {
    // Subscribe to query params to support card clicks, deep links and back navigation
    this.route.queryParams.subscribe((params) => {
      this.activeFilters.set(params);

      // Determine selectedCard based on params
      if (params['type'] === 'Revenue' && params['status'] === 'Paid' && !params['startDate']) {
        this.selectedCard.set('revenue');
      } else if (params['type'] === 'Expense') {
        this.selectedCard.set('expenses');
      } else if (params['status'] === 'Pending') {
        this.selectedCard.set('pending');
      } else if (params['status'] === 'Paid' && !params['type']) {
        this.selectedCard.set('paid');
      } else if (params['status'] === 'Failed') {
        this.selectedCard.set('failed');
      } else if (
        params['type'] === 'Revenue' &&
        params['status'] === 'Paid' &&
        params['startDate']
      ) {
        this.selectedCard.set('monthly');
      } else {
        this.selectedCard.set('');
      }

      this.pageNumber.set(params['page'] ? parseInt(params['page'], 10) : 1);
      this.pageSize.set(params['size'] ? parseInt(params['size'], 10) : 10);
      this.sortColumn.set(params['sortBy'] || '');
      this.sortDirection.set(params['sortDirection'] || '');
      this.searchQuery.set(params['search'] || '');
      this.loadData();
      this.loadDashboardStats();
    });
  }

  async loadDashboardStats(): Promise<void> {
    this.dashboardError.set(false);
    try {
      this.dashboardStats.set(await this.financeService.getDashboard());
    } catch (err) {
      this.dashboardStats.set(null);
      this.dashboardError.set(true);
      console.error('Failed to load dashboard stats', err);
    }
  }

  async loadData(): Promise<void> {
    this.isLoading.set(true);
    try {
      await this.financeService.loadAll(this.buildFinancePayload());
      this.data.set(this.financeService.items() as any[]);
      this.totalCount.set(this.financeService.totalCount());
    } catch (err) {
      console.error('Failed to load finance transactions', err);
      this.data.set([]);
      this.totalCount.set(0);
    } finally {
      this.isLoading.set(false);
    }
  }

  private getExportFilters(): FinanceFilters {
    return this.buildFinancePayload();
  }

  private buildFinancePayload(): FinanceFilters {
    const active = this.activeFilters();
    const statusMap: Record<string, number> = { Pending: 0, Paid: 1, Failed: 2, Outstanding: 3 };
    const methodMap: Record<string, number> = { UPI: 0, Card: 1, 'Net Banking': 2, Cash: 3 };
    const payload: FinanceFilters = {
      pageSize: this.pageSize(),
      pageNumber: this.pageNumber(),
      stringSearch: this.searchQuery() || undefined,
      category: active['category'] || undefined,
      type: active['type'] || undefined,
      status: mapStatus(active['status'], value => statusMap[value]),
      paymentMethod: mapStatus(active['paymentMethod'], value => methodMap[value]),
      startDate: this.toApiDate(active['startDate']),
      endDate: this.toApiDate(active['endDate']),
      sortColumn: this.sortColumn() || undefined,
      sortOrder: this.sortDirection() || undefined,
    };

    return Object.fromEntries(
      Object.entries(payload).filter(([, value]) => value !== undefined && value !== null && value !== ''),
    ) as FinanceFilters;
  }

  private toApiDate(value: unknown): string | undefined {
    if (!value) return undefined;
    const date = value instanceof Date ? value : new Date(String(value));
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.financeService.exportExcel(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.financeService.exportPdf(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingPdf.set(false);
        this.toast.success('PDF exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingPdf),
    });
  }

  private handleExportError(err: any, loadingSignal: ReturnType<typeof signal<boolean>>): void {
    loadingSignal.set(false);

    // Because responseType is 'blob', error bodies arrive as a Blob too — read them as text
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

  onFilterApply(filters: Record<string, any>): void {
    const filterParams: Record<string, any> = {};
    for (const config of this.filterConfig) {
      filterParams[config.key] = filters[config.key] ?? null;
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...filterParams, page: 1, size: this.pageSize(), sortBy: this.sortColumn() || undefined, sortDirection: this.sortDirection() || undefined },
      queryParamsHandling: 'merge',
    });
  }

  onFilterReset(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: 1, size: this.pageSize() },
    });
  }

  onPageChange(event: PageEvent): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: event.pageIndex + 1, size: event.pageSize },
      queryParamsHandling: 'merge',
    });
  }

  onSearch(value: string): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: value || null, page: 1 },
      queryParamsHandling: 'merge',
    });
  }

  onCardClick(cardType: string): void {
    const filters = { ...this.activeFilters() };
      delete filters['startDate'];
      delete filters['endDate'];
      delete filters['status'];
      delete filters['type'];
      delete filters['category'];
    const today = new Date();
    
    switch (cardType) {
      case 'revenue':
        filters['type'] = 'Revenue';
        filters['status'] = 'Paid';
        break;
      case 'expenses':
        filters['type'] = 'Expense';
        break;
      case 'pending':
        filters['status'] = 'Pending';
        break;
      case 'paid':
        filters['status'] = 'Paid';
        break;
      case 'failed':
        filters['status'] = 'Failed';
        break;
      case 'refunds':
        this.router.navigate(['/refunds'], { queryParams: {} });
        return;
      case 'monthly':
        filters['type'] = 'Revenue';
        filters['status'] = 'Paid';
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        filters['startDate'] = startOfMonth.toISOString();
        filters['endDate'] = endOfMonth.toISOString();
        break;
    }

    this.selectedCard.set(cardType);

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...filters, page: 1, size: this.pageSize() },
    });
  }

  resetSelection(): void {
    this.selectedCard.set('');
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: 1, size: this.pageSize() },
    });
  }

  onAdd(): void {
    const dialogRef = this.dialog.open(FinanceFormDialog, {
      width: '640px',
      maxWidth: '95vw',
      data: {},
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.financeService.create(result);
          this.toast.success('Transaction created successfully');
          this.loadData();
          this.loadDashboardStats();
        } catch {
          this.toast.error('Failed to create transaction');
        }
      }
    });
  }

  onView(row: any): void {
    this.dialog.open(FinanceDetailDialog, {
      width: '550px',
      data: { item: row },
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(FinanceFormDialog, {
      width: '640px',
      maxWidth: '95vw',
      data: { item: row },
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.financeService.update(row.id, result);
          this.toast.success('Transaction updated successfully');
          this.loadData();
          this.loadDashboardStats();
        } catch {
          this.toast.error('Failed to update transaction');
        }
      }
    });
  }

  onDelete(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Transaction',
        message: 'Are you sure you want to delete this transaction record?',
        itemName: `ID: ${row.id} (₹${row.amount})`,
      },
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
        try {
          await this.financeService.delete(row.id);
          this.toast.success('Transaction deleted successfully');
          this.loadData();
          this.loadDashboardStats();
        } catch {
          this.toast.error('Failed to delete transaction');
        }
      }
    });
  }

  triggerExport(): void {
    if (this.dataTable) {
      this.dataTable.exportCSV();
    }
  }

  onCustomAction(event: { action: string; row: any }): void {
    if (event.action === 'refund') {
      this.onRefund(event.row);
    }
  }

  onRefund(row: any): void {
    const dialogRef = this.dialog.open(RefundDialog, {
      width: '500px',
      data: {
        bookingId: row.bookingId || '',
        bookingNumber: row.bookingNumber || '',
        paymentId: row.paymentId || row.id || '',
        amount: row.amount || 0,
      }
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.refundService.createRefund({
            bookingId: row.bookingId,
            refundAmount: result.refundAmount,
            refundReason: result.refundReason,
            refundType: result.refundType,
            adminNotes: result.adminNotes || undefined,
          });
          this.toast.success('Refund initiated successfully');
          this.loadData();
          this.loadDashboardStats();
        } catch {
          this.toast.error('Failed to initiate refund');
        }
      }
    });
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
