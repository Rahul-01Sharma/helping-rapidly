import { Component, signal, inject, OnInit, ViewChild } from '@angular/core';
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
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { PayrollService } from '../../../../services/api-services';
import { PayrollFormDialog } from '../../dialogs/payroll-form-dialog';
import { PayrollDetailDialog } from '../../dialogs/payroll-detail-dialog';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { ToastService } from '../../../../services/toast.service';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-payroll-management',
  standalone: true,
  imports: [
    CommonModule, MatCardModule, MatIconModule, MatButtonModule, MatDialogModule,
    PageHeader, DataTable, StatCard, FilterPanel, SearchBar
  ],
  templateUrl: './payroll-management.html',
  styleUrl: './payroll-management.scss',
})
export class PayrollManagement implements OnInit {
  private payrollService = inject(PayrollService);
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

  activeFilters = signal<Record<string, any>>({});
  sortColumn = signal<string>('');
  sortDirection = signal<SortDirection>('');
  selectedCard = signal<string>('');
  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  filterConfig: FilterConfig[] = [
    { key: 'paymentStatus', label: 'Payment Status', type: 'select', multiple: false, options: [
      { label: 'Pending', value: 0 },
      { label: 'Paid', value: 1 },
      { label: 'Failed', value: 2 },
      { label: 'Refunded', value: 3 },
      { label: 'PartiallyRefunded', value: 4 }
    ] },
    { key: 'earningType', label: 'Earning Type', type: 'select', multiple: false, options: [
      { label: 'Job', value: 0 },
      { label: 'Incentive', value: 1 },
      { label: 'Penalty', value: 2 },
      { label: 'Bonus', value: 3 },
      { label: 'Referral', value: 4 }
    ] },
  ];

  dashboardStats = signal({
    totalEmployees: 0,
    salaryPaid: 0,
    pendingSalary: 0,
    payrollProcessed: 0,
    upcomingPayroll: 0,
    monthlyPayrollSummary: 0,
  });

  getEarningTypeLabel(type: number): string {
    switch(type) {
      case 0: return 'Job';
      case 1: return 'Incentive';
      case 2: return 'Penalty';
      case 3: return 'Bonus';
      case 4: return 'Referral';
      default: return 'Unknown';
    }
  }

  getPaymentStatusLabel(status: number): string {
    switch(status) {
      case 0: return 'Pending';
      case 1: return 'Paid';
      case 2: return 'Failed';
      case 3: return 'Refunded';
      case 4: return 'PartiallyRefunded';
      default: return 'Unknown';
    }
  }

  columns: TableColumn[] = [
    { columnDef: 'workerName', header: 'Worker Name', cell: (r: any) => r.workerName , sortable: true },
    { columnDef: 'earningType', header: 'Type', cell: (r: any) => this.getEarningTypeLabel(r.earningType) , sortable: true },
    { columnDef: 'amount', header: 'Amount', cell: (r: any) => '?' + (r.amount || 0).toLocaleString() , sortable: true },
    { columnDef: 'earningDate', header: 'Date', cell: (r: any) => r.earningDate ? new Date(r.earningDate).toLocaleDateString() : 'N/A' , sortable: true },
    { columnDef: 'description', header: 'Description', cell: (r: any) => r.description || '-', sortable: false },
    { columnDef: 'paymentStatus', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(this.getPaymentStatusLabel(r.paymentStatus)) , sortable: true },
  ];

  ngOnInit(): void {
    this.initialSearch = this.route.snapshot.queryParamMap.get('search') ?? '';
    this.route.queryParams.subscribe(params => {
      this.activeFilters.set(params);
      
      this.sortColumn.set(params['sortBy'] || '');
      this.sortDirection.set((params['sortDirection'] || '') as SortDirection);

      this.pageNumber.set(params['page'] ? parseInt(params['page'], 10) : 1);
      this.pageSize.set(params['size'] ? parseInt(params['size'], 10) : 10);
      this.loadData();
    });
  }

  async loadData(): Promise<void> {
    this.isLoading.set(true);
    try {
      const active = this.activeFilters();
      const builder = QueryBuilder.create()
        .withPage(this.pageNumber(), this.pageSize())
        .withSort(this.sortColumn(), this.sortDirection() as any);
        
      if (active['search']) {
        builder.withSearch(active['search']);
      }
      if (active['paymentStatus'] != null) {
        builder.withFilter('paymentStatus', active['paymentStatus']);
      }
      if (active['earningType'] != null) {
        builder.withFilter('earningType', active['earningType']);
      }

      await this.payrollService.loadAll(builder.build());
      this.data.set(this.payrollService.items());
      this.totalCount.set(this.payrollService.totalCount());

      // Temporary local stats for dashboard since there is no admin-wide stats endpoint
      this.calculateStats(this.payrollService.items());
    } catch (err) {
      this.toast.error('Failed to load payroll data');
    } finally {
      this.isLoading.set(false);
    }
  }

  calculateStats(items: any[]) {
    const salaryPaid = items.filter(x => x.paymentStatus === 1).reduce((s, x) => s + x.amount, 0);
    const pendingSalary = items.filter(x => x.paymentStatus === 0).reduce((s, x) => s + x.amount, 0);
    const totalWorkers = new Set(items.map(x => x.workerId)).size;
    
    this.dashboardStats.set({
      totalEmployees: totalWorkers,
      salaryPaid: salaryPaid,
      pendingSalary: pendingSalary,
      payrollProcessed: items.filter(x => x.paymentStatus === 1).length,
      upcomingPayroll: items.filter(x => x.paymentStatus === 0).length,
      monthlyPayrollSummary: salaryPaid + pendingSalary,
    });
  }

  onFilterApply(filters: Record<string, any>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...filters, page: 1, size: this.pageSize(), sortBy: this.sortColumn(), sortDirection: this.sortDirection() },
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
    this.router.navigate([], { relativeTo: this.route, queryParams: { search: this.activeFilters()['search'] || undefined } });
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

  onPageChange(event: PageEvent): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        ...this.activeFilters(),
        page: event.pageIndex + 1,
        size: event.pageSize,
        sortBy: this.sortColumn() || undefined,
        sortDirection: this.sortDirection() || undefined,
      },
    });
  }

  onAdd(): void {
    const dialogRef = this.dialog.open(PayrollFormDialog, {
      width: '500px',
      data: { item: null }
    });
    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.payrollService.create(result);
          this.toast.success('Worker earning added successfully');
          this.loadData();
        } catch {
          this.toast.error('Failed to add worker earning');
        }
      }
    });
  }

  onView(row: any): void {
    this.dialog.open(PayrollDetailDialog, {
      width: '500px',
      data: { item: row }
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(PayrollFormDialog, {
      width: '500px',
      data: { item: row }
    });
    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.payrollService.update(row.id, result);
          this.toast.success('Worker earning updated successfully');
          this.loadData();
        } catch {
          this.toast.error('Failed to update worker earning');
        }
      }
    });
  }

  onDelete(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Earning Record',
        message: `Are you sure you want to delete this earning record for ${row.workerName}?`,
        itemName: `Earning Amount: ?${row.amount}`
      }
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
        try {
          await this.payrollService.delete(row.id);
          this.toast.success('Record deleted successfully');
          this.loadData();
        } catch {
          this.toast.error('Failed to delete record');
        }
      }
    });
  }

  onCardClick(cardName: string): void {
    this.selectedCard.set(cardName);
    const newFilters: Record<string, any> = {};
    if (this.activeFilters()['search']) newFilters['search'] = this.activeFilters()['search'];

    if (cardName === 'paid') {
      newFilters['paymentStatus'] = 1;
    } else if (cardName === 'pending') {
      newFilters['paymentStatus'] = 0;
    } else if (cardName === 'upcoming') {
      newFilters['paymentStatus'] = 0;
    }

    this.onFilterApply(newFilters);
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.payrollService.exportExcel(this.getExportPayload()).subscribe({
      next: () => { this.isExportingExcel.set(false); this.toast.success('Excel exported successfully.'); },
      error: (err) => { this.isExportingExcel.set(false); this.toast.error(err.message || 'Excel export failed.'); },
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.payrollService.exportPdf(this.getExportPayload()).subscribe({
      next: () => { this.isExportingPdf.set(false); this.toast.success('PDF exported successfully.'); },
      error: (err) => { this.isExportingPdf.set(false); this.toast.error(err.message || 'PDF export failed.'); },
    });
  }

  private getExportPayload(): Record<string, any> {
    const active = this.activeFilters();
    return Object.fromEntries(Object.entries({
      pageSize: this.pageSize(),
      pageNumber: this.pageNumber(),
      stringSearch: active['search'] || undefined,
      paymentStatus: active['paymentStatus'] != null ? active['paymentStatus'] : undefined,
      earningType: active['earningType'] != null ? active['earningType'] : undefined,
    }).filter(([_, v]) => v != null));
  }
}
