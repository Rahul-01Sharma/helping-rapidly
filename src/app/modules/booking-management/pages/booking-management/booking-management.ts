import { Component, signal, inject, OnInit, ChangeDetectorRef , computed} from '@angular/core';
import { personOptionLabel } from '../../../../shared/utils/person-option-label';
import { Router, ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { BookingApiService, BookingFilters } from '../../../../services/booking-api.service';
import { CustomerApiService } from '../../../../services/customer-api.service';
import { WorkerApiService } from '../../../../services/api-services';
import { ServiceItemService } from '../../../../services/service.service';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { HttpService } from '../../../../core/api/http.service';
import { API_ENDPOINTS } from '../../../../core/api/api-endpoints';
import { MatDialog } from '@angular/material/dialog';
import { BookingDetailsDialog } from '../../dialogs/booking-details-dialog';
import { EditBookingDialog } from '../../dialogs/edit-booking-dialog';
import { ToastService } from '../../../../services/toast.service';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { toBookingStatusValue } from '../../../../shared/utils/booking-status.util';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { sortRows, toSortField } from '../../../../shared/utils/table-sort.util';

@Component({
  selector: 'app-booking-management',
  standalone: true,
  imports: [
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    PageHeader,
    SearchBar,
    DataTable,
    StatCard,
    MatSnackBarModule,
    FilterPanel,
  ],
  templateUrl: './booking-management.html',
  styleUrl: './booking-management.scss',
})
export class BookingManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private bookingService = inject(BookingApiService);
  private customerService = inject(CustomerApiService);
  private workerService = inject(WorkerApiService);
  private serviceItemService = inject(ServiceItemService);
  private dialog = inject(MatDialog);
  private http = inject(HttpService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);
  isCardLoading = signal(false);
  activeCard = signal<string | null>(null);
  isExporting = signal(false);

  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  // Dropdown lists
  customers = signal<any[]>([]);
  workers = signal<any[]>([]);
  services = signal<any[]>([]);

  filterConfig: FilterConfig[] = [
    {
      key: 'status',
      label: 'Booking Status',
      type: 'select', multiple: true,
      options: [
        { label: 'Pending', value: '0' },
        { label: 'Confirmed', value: '1' },
        { label: 'Assigned (Worker Assigned)', value: '2' },
        { label: 'In Progress (Service Started)', value: '5' },
        { label: 'Completed', value: '7' },
        { label: 'Cancelled', value: '8' },
        { label: 'Refunded', value: '10' },
        { label: 'No Worker Available', value: '12' },
      ],
    },
    {
      key: 'customerId',
      label: 'Customer',
      type: 'select',
      options: [],
    },
    {
      key: 'workerId',
      label: 'Worker',
      type: 'select',
      options: [],
    },
    {
      key: 'serviceId',
      label: 'Service',
      type: 'select',
      options: [],
    },
    {
      key: 'paymentStatus',
      label: 'Payment Status',
      type: 'select', multiple: true,
      options: [
        { label: 'Pending', value: '0' },
        { label: 'Paid', value: '1' },
        { label: 'Failed', value: '2' },
        { label: 'Refunded', value: '3' },
      ],
    },
    { key: 'fromDate', label: 'From Date', type: 'date' },
    { key: 'toDate', label: 'To Date', type: 'date' },
  ];

  statCards = [
    {
      title: 'Total Bookings',
      value: 0,
      icon: 'event_note',
      change: 8.3,
      color: 'bookings' as const,
    },
    { title: 'In Progress', value: 0, icon: 'pending', change: 5.1, color: 'revenue' as const },
    { title: 'Completed', value: 0, icon: 'check_circle', change: 12.4, color: 'workers' as const },
    { title: 'Cancelled', value: 0, icon: 'cancel', change: -3.2, color: 'complaints' as const },
  ];

  columns: TableColumn[] = [
    {
      columnDef: 'id',
      header: 'Booking #',
      sortField: 'bookingNumber',
      sortValue: (r: any) => r.bookingNumber || r.id,
      cell: (r: any) => r.bookingNumber || r.id?.substring(0, 8) || '',
    },
    {
      columnDef: 'customer',
      header: 'Customer',
      sortField: 'customerName',
      sortValue: (r: any) => r.customerName || r.customerPhone,
      isHtml: true,
      cell: (r: any) =>
        `<div class="customer-cell"><div class="customer-name">${r.customerName || '—'}</div><div class="customer-phone">${r.customerPhone || '—'}</div></div>`,
    },
    {
      columnDef: 'service',
      header: 'Service',
      sortField: 'serviceName',
      sortValue: (r: any) => r.serviceName,
      cell: (r: any) => r.serviceName || r.serviceId || '—',
    },
    {
      columnDef: 'worker',
      header: 'Worker',
      sortField: 'assignedWorkerName',
      sortValue: (r: any) => r.assignedWorkerName,
      cell: (r: any) => r.assignedWorkerName || r.assignedWorkerId || '—',
    },
    {
      columnDef: 'amount',
      header: 'Amount',
      sortField: 'totalAmount',
      sortValue: (r: any) => r.totalAmount,
      cell: (r: any) => (r.totalAmount ? '₹' + r.totalAmount.toLocaleString('en-IN') : '—'),
    },
    {
      columnDef: 'date',
      header: 'Date',
      sortField: 'scheduledAt',
      sortValue: (r: any) => (r.scheduledAt ? new Date(r.scheduledAt).getTime() : null),
      cell: (r: any) => (r.scheduledAt ? new Date(r.scheduledAt).toLocaleDateString('en-IN') : '—'),
    },
    {
      columnDef: 'status',
      header: 'Status',
      sortField: 'status',
      sortValue: (r: any) => toBookingStatusValue(r.status),
      isBadge: true,
      cell: (r: any) => this.getStatusBadge(r.status),
    },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void {
    this.loadFilterOptions().then(() => {
      this.route.queryParams.subscribe((params) => {
        this.activeFilters.set(params);

        this.pageNumber.set(params['page'] ? parseInt(params['page'], 10) : 1);
        this.pageSize.set(params['size'] ? parseInt(params['size'], 10) : 10);

        const searchParam = params['search'] || '';
        this.searchQuery.set(searchParam);

        if (params['status'] == '5') this.activeCard.set('In Progress');
        else if (params['status'] == '7') this.activeCard.set('Completed');
        else if (params['status'] == '8') this.activeCard.set('Cancelled');
        else this.activeCard.set(null);

        const openBookingId = params['openBookingId'];
        if (openBookingId) {
          this.openBookingDetailsById(openBookingId);
        }
        this.loadData();
      });
    });
    this.loadDashboardStats();
  }

  async openBookingDetailsById(id: string) {
    try {
      const res = await this.bookingService.loadById(id);
      if (res) {
        this.dialog.open(BookingDetailsDialog, {
          width: '800px',
          data: { booking: res },
        });
      }
    } catch (err) {
      this.toast.error('Could not open booking details. It may have been deleted.');
    }
  }

  async loadDashboardStats(): Promise<void> {
    try {
      const qTotal: any = QueryBuilder.create().withPage(1, 1).build();
      this.http.postPagedData<any, any>(API_ENDPOINTS.BOOKING.GET_ALL, qTotal).then((res) => {
        this.statCards[0].value = res.totalCount;
      });

      const qInProg: any = QueryBuilder.create().withPage(1, 1).build();
      qInProg.status = 5; // In Progress
      this.http.postPagedData<any, any>(API_ENDPOINTS.BOOKING.GET_ALL, qInProg).then((res) => {
        this.statCards[1].value = res.totalCount;
      });

      const qComp: any = QueryBuilder.create().withPage(1, 1).build();
      qComp.status = 7; // Completed
      this.http.postPagedData<any, any>(API_ENDPOINTS.BOOKING.GET_ALL, qComp).then((res) => {
        this.statCards[2].value = res.totalCount;
      });

      const qCanc: any = QueryBuilder.create().withPage(1, 1).build();
      qCanc.status = 8; // Cancelled
      this.http.postPagedData<any, any>(API_ENDPOINTS.BOOKING.GET_ALL, qCanc).then((res) => {
        this.statCards[3].value = res.totalCount;
      });
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    }
  }

  private getExportFilters(): BookingFilters {
    const panelFilters = this.activeFilters();
    return {
      pageSize: this.pageSize(),
      pageNumber: this.pageNumber(),
      stringSearch: this.searchQuery() || undefined,
      status: panelFilters['status'] ?? undefined,
      paymentStatus: panelFilters['paymentStatus'] ?? undefined,
      customerId: panelFilters['customerId'] || undefined,
      assignedWorkerId: panelFilters['workerId'] || undefined,
      serviceId: panelFilters['serviceId'] || undefined,
      fromDate: panelFilters['fromDate'] || undefined,
      toDate: panelFilters['toDate'] || undefined,
    };
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.bookingService.exportExcel(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.bookingService.exportPdf(this.getExportFilters()).subscribe({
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

  private getFileDate(): string {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    return `${year}${month}${day}_${hours}${minutes}${seconds}`;
  }
  async loadFilterOptions(): Promise<void> {
    try {
      const query = QueryBuilder.create().withPage(1, 1000).build();

      this.customerService.loadAll(query).then(() => {
        const customers = this.customerService.items() as any[];
        this.customers.set(customers);
        this.setFilterOptions('customerId', customers.filter(c => c.id).map((c) => ({
            label: personOptionLabel(c),
            value: c.id,
          })));
      });

      this.workerService.loadAll(query).then(() => {
        const workers = this.workerService.items() as any[];
        this.workers.set(workers);
        this.setFilterOptions('workerId', workers.filter(w => w.id).map((w) => ({
            label: personOptionLabel(w, 'Worker'),
            value: w.id,
          })));
      });

      this.serviceItemService.getServices(1000, 1, '').subscribe({
        next: (res) => {
          if (res.data?.data) {
            const services = res.data.data;
            this.services.set(services);
            this.setFilterOptions('serviceId', services.filter((s: any) => s.id).map((s: any) => ({ label: s.name?.trim() || 'Unnamed service', value: s.id })));
          }
        },
      });
    } catch (err) {
      console.error('Failed to load filter options:', err);
    }
  }

  private setFilterOptions(key: string, options: { label: string; value: string }[]): void {
    const unique = [...new Map(options.map(option => [option.value, option])).values()];
    unique.sort((a, b) => a.label.localeCompare(b.label));
    this.filterConfig = this.filterConfig.map(config => config.key === key
      ? { ...config, options: [{ label: 'All', value: '' }, ...unique] }
      : config);
    this.cdr.markForCheck();
  }

    

  async loadData(): Promise<void> {
    this.isLoading.set(true);
    let queryBuilder = QueryBuilder.create()
      .withPage(this.pageNumber(), this.pageSize())
      .withSearch(this.searchQuery());

    const filters = this.activeFilters();
    Object.keys(filters).forEach((k) => {
      if (k !== 'page' && k !== 'size' && k !== 'search') {
        if (k === 'workerId')
          queryBuilder = queryBuilder.withFilter('assignedWorkerId', filters[k]);
        else if (k === 'fromDate' || k === 'toDate')
          queryBuilder = queryBuilder.withFilter(k, this.toApiDate(filters[k]));
        else queryBuilder = queryBuilder.withFilter(k, filters[k]);
      }
    });

    // Send the chosen column/direction to the API (previously the sort was stored but never sent).
    const sortColumn = this.sortColumn();
    const sortDirection = this.sortDirection();
    if (sortColumn && sortDirection) {
      queryBuilder = queryBuilder.withSort(toSortField(this.columns, sortColumn), sortDirection);
    }

    const query = queryBuilder.build();

    await this.bookingService.loadAll(query);
    // Also order the rows on screen so asc/desc is always visible, even if the API ignores an unknown sort field.
    this.data.set(sortRows(this.bookingService.items() as any[], this.columns, sortColumn, sortDirection));
    this.totalCount.set(this.bookingService.totalCount());
    this.isLoading.set(false);
  }

  private toApiDate(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
  }

  getStatusBadge(status: number | string): { text: string; type: string } {
    const labels = [
      'Pending', 'Confirm', 'Assign', 'On Way', 'Arrive', 'Progress', 'OTP Done', 'Done',
      'Cancel', 'Reject', 'Refund', 'Worker Wait', 'No Worker', 'Cust Cancel', 'No Show'
    ];
    // Short labels don't match StatusColorUtil's text rules, so color is picked by status value.
    const types = [
      'warning', 'info', 'info', 'info', 'info', 'info', 'warning', 'success',
      'danger', 'danger', 'danger', 'warning', 'danger', 'danger', 'danger'
    ];
    const index = toBookingStatusValue(status);
    return { text: labels[index] ?? 'Unknown', type: types[index] ?? 'neutral' };
  }

  onSearch(q: string) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: q || null, page: 1 },
      queryParamsHandling: 'merge',
    });
  }

  onFilterApply(filters: Record<string, any>): void {
    const filterParams: Record<string, any> = {};
    for (const config of this.filterConfig) {
      filterParams[config.key] = filters[config.key] ?? null;
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...filterParams, page: 1, size: this.pageSize() },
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

  async onStatCardClick(title: string): Promise<void> {
    this.isCardLoading.set(true);
    let status = null;
    if (this.activeCard() === title || title.startsWith('Total')) {
      this.activeCard.set(null);} else {
      this.activeCard.set(title);
      if (title === 'In Progress') status = '5';
      else if (title === 'Completed') status = '7';
      else if (title === 'Cancelled') status = '8';
    }

    try {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { status: status, page: 1 },
        queryParamsHandling: 'merge',
      });
      await new Promise((r) => setTimeout(r, 400));
    } finally {
      this.isCardLoading.set(false);
    }
  }

  resetStatFilter(): void {
    this.activeCard.set(null);this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status: null, page: 1 },
      queryParamsHandling: 'merge',
    });
  }

  onView(i: any) {
    const dialogRef = this.dialog.open(BookingDetailsDialog, {
      width: '800px',
      data: { booking: i },
    });
    dialogRef.afterClosed().subscribe((res) => {
      if (res) {
        this.loadData();
      }
    });
  }

  readonly isBookingActionVisible = (action: string, booking: any): boolean => {
    if (action !== 'edit') return true;
    const status = booking.currentBookingStatus ?? booking.status;
    return status === 0 || (typeof status === 'string' && ['0', 'pending'].includes(status.trim().toLowerCase()));
  };

  onEdit(i: any) {
    if (!this.isBookingActionVisible('edit', i)) return;
    const dialogRef = this.dialog.open(EditBookingDialog, {
      width: '600px',
      data: { booking: i },
    });
    dialogRef.afterClosed().subscribe((res) => {
      if (res) {
        this.loadData();
      }
    });
  }

  onDelete(i: any) {
    this.toast.info('Delete booking not implemented yet');
  }

  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort.
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    if (this.pageNumber() !== 1) {
      // Go back to page 1; the query-param subscription reloads the data.
      this.router.navigate([], { relativeTo: this.route, queryParams: { page: 1 }, queryParamsHandling: 'merge' });
    } else {
      this.loadData();
    }
  }

}
