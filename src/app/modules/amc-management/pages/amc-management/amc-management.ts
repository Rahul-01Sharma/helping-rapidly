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
import { AmcService } from '../../../../services/api-services';
import { AmcFormDialog } from '../../dialogs/amc-form-dialog';
import { AmcDetailDialog } from '../../dialogs/amc-detail-dialog';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { ToastService } from '../../../../services/toast.service';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-amc-management',
  standalone: true,
  imports: [
    CommonModule, MatCardModule, MatIconModule, MatButtonModule, MatDialogModule,
    PageHeader, DataTable, StatCard, FilterPanel, SearchBar
  ],
  templateUrl: './amc-management.html',
  styleUrl: './amc-management.scss',
})
export class AmcManagement implements OnInit {
  private amcService = inject(AmcService);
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
    { key: 'category', label: 'Category', type: 'select', multiple: true, options: [
      { label: 'AMC', value: 'AMC' },
      { label: 'Membership', value: 'Membership' },
    ] },
    { key: 'status', label: 'Status', type: 'select', multiple: true, options: [
      { label: 'Active', value: 'Active' },
      { label: 'Expired', value: 'Expired' },
      { label: 'Renewal Due', value: 'Renewal Due' },
    ] },
    { key: 'startDate', label: 'Start Date', type: 'date' },
    { key: 'endDate', label: 'End Date', type: 'date' },
  ];

  dashboardStats = signal({
    activeAmc: 0,
    expiredAmc: 0,
    renewalDue: 0,
    activeMembership: 0,
    expiredMembership: 0,
    membershipRevenue: 0,
  });

  columns: TableColumn[] = [
    { columnDef: 'id', header: 'Agreement ID', cell: (r: any) => r.id , sortable: true },
    { columnDef: 'customer', header: 'Customer Name', cell: (r: any) => r.customerName , sortable: true },
    { columnDef: 'type', header: 'Type', cell: (r: any) => r.type , sortable: true },
    { columnDef: 'planName', header: 'Plan Name', cell: (r: any) => r.planName , sortable: true },
    { columnDef: 'amount', header: 'Amount', cell: (r: any) => '₹' + (r.amount || 0).toLocaleString() , sortable: true },
    { columnDef: 'startDate', header: 'Start Date', cell: (r: any) => r.startDate ? new Date(r.startDate).toLocaleDateString() : '—' , sortable: true },
    { columnDef: 'endDate', header: 'End Date', cell: (r: any) => r.endDate ? new Date(r.endDate).toLocaleDateString() : '—' , sortable: true },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.status) , sortable: true },
    { columnDef: 'paymentStatus', header: 'Payment', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.paymentStatus) , sortable: true },
  ];

  ngOnInit(): void {
    this.initialSearch = this.route.snapshot.queryParamMap.get('search') ?? '';
    this.route.queryParams.subscribe(params => {
      this.activeFilters.set(params);
      
      // Card state is independent of filter params

      this.pageNumber.set(params['page'] ? parseInt(params['page'], 10) : 1);
      this.pageSize.set(params['size'] ? parseInt(params['size'], 10) : 10);
      this.loadData();
      this.loadDashboardStats();
    });
  }

  async loadDashboardStats(): Promise<void> {
    try {
      const stats = await this.amcService.getDashboard();
      if (stats) {
        this.dashboardStats.set({
          activeAmc: stats.activeAmc || 0,
          expiredAmc: stats.expiredAmc || 0,
          renewalDue: stats.renewalDue || 0,
          activeMembership: stats.activeMembership || 0,
          expiredMembership: stats.expiredMembership || 0,
          membershipRevenue: stats.membershipRevenue || 0,
        });
      }
    } catch (err) {
      console.error('Failed to load dashboard stats', err);
    }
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
      if (active['status']) {
        builder.withFilter('status', active['status']);
      }
      if (active['category']) {
        builder.withFilter('type', active['category']);
      }
      if (active['startDate']) {
        builder.withFilter('startDate', active['startDate']);
      }
      if (active['endDate']) {
        builder.withFilter('endDate', active['endDate']);
      }

      const query = builder.build();
      await this.amcService.loadAll(query);
      this.data.set(this.amcService.items() as any[]);
      this.totalCount.set(this.amcService.totalCount());
    } catch (err) {
      console.error('Failed to load agreements', err);
      this.data.set([]);
      this.totalCount.set(0);
    } finally {
      this.isLoading.set(false);
    }
  }

  onFilterApply(filters: Record<string, any>): void {
    const filterParams: Record<string, any> = {};
    for (const config of this.filterConfig) filterParams[config.key] = filters[config.key] ?? null;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...filterParams, page: 1, size: this.pageSize() },
      queryParamsHandling: 'merge'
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
      queryParams: { page: 1, size: this.pageSize(), search: this.activeFilters()['search'] || undefined }
    });
  }

  onPageChange(event: PageEvent): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: event.pageIndex + 1, size: event.pageSize },
      queryParamsHandling: 'merge'
    });
  }

  onCardClick(cardType: string): void {
    const title = arguments[0];
    if (this.selectedCard() === title) {
      this.selectedCard.set('');
    } else {
      this.selectedCard.set(title);
    }
    if (this.pageNumber) this.pageNumber.set(1);
    this.router.navigate([], { relativeTo: this.route, queryParams: { page: 1, size: this.pageSize(), sortBy: this.sortColumn() || undefined, sortDirection: this.sortDirection() || undefined }, queryParamsHandling: 'merge' });
  }

  resetSelection(): void {
    this.selectedCard.set('');
  }


  onAdd(): void {
    const dialogRef = this.dialog.open(AmcFormDialog, {
      width: '500px',
      data: {}
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.amcService.create(result);
          this.toast.success('Agreement/Membership created successfully');
          this.loadData();
          this.loadDashboardStats();
        } catch {
          this.toast.error('Failed to create agreement');
        }
      }
    });
  }

  onView(row: any): void {
    this.dialog.open(AmcDetailDialog, {
      width: '500px',
      data: { item: row }
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(AmcFormDialog, {
      width: '500px',
      data: { item: row }
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.amcService.update(row.id, result);
          this.toast.success('Agreement/Membership updated successfully');
          this.loadData();
          this.loadDashboardStats();
        } catch {
          this.toast.error('Failed to update agreement');
        }
      }
    });
  }

  onDelete(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Record',
        message: `Are you sure you want to delete the agreement/membership for ${row.customerName}?`,
        itemName: `ID: ${row.id} (${row.planName})`
      }
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
        try {
          await this.amcService.delete(row.id);
          this.toast.success('Record deleted successfully');
          this.loadData();
          this.loadDashboardStats();
        } catch {
          this.toast.error('Failed to delete record');
        }
      }
    });
  }

  triggerExport(): void {
    if (this.dataTable) {
      this.dataTable.exportCSV();
    }
  }

  private getExportPayload(): Record<string, any> {
    const active = this.activeFilters();
    return Object.fromEntries(Object.entries({
      pageSize: this.pageSize(),
      pageNumber: this.pageNumber(),
      stringSearch: active['search'] || undefined,
        sortColumn: this.sortColumn() || undefined,
        sortOrder: this.sortDirection() || undefined,
      status: active['status'] || undefined,
      type: active['category'] || undefined,
      startDate: active['startDate'] || undefined,
      endDate: active['endDate'] || undefined,
    }).filter(([, value]) => value !== undefined && value !== null && value !== ''));
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.amcService.exportExcel(this.getExportPayload()).subscribe({
      next: () => { this.isExportingExcel.set(false); this.toast.success('Excel exported successfully.'); },
      error: (err) => { this.isExportingExcel.set(false); this.toast.error(err.message || 'Excel export failed.'); },
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.amcService.exportPdf(this.getExportPayload()).subscribe({
      next: () => { this.isExportingPdf.set(false); this.toast.success('PDF exported successfully.'); },
      error: (err) => { this.isExportingPdf.set(false); this.toast.error(err.message || 'PDF export failed.'); },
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

