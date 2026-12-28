import { Component, signal, inject, OnInit , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { ComplaintFilters, ComplaintService } from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { FilterConfig, FilterPanel } from '../../../../shared/components/filter-panel/filter-panel';
import { ToastService } from '../../../../services/toast.service';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-complaint-management',
  standalone: true,
  imports: [
    MatCardModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatSelectModule, MatInputModule, FormsModule,
      PageHeader, SearchBar, DataTable, StatCard, FilterPanel
  ],
  templateUrl: './complaint-management.html',
  styleUrl: './complaint-management.scss',
})
export class ComplaintManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private complaintService = inject(ComplaintService);
  private toast = inject(ToastService);

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== ''; });

  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  filterConfig: FilterConfig[] = [
    { key: 'status', label: 'Status', type: 'select', multiple: true, options: [
      { label: 'All Statuses', value: '' }, { label: 'Open', value: 'Open' },
      { label: 'In Progress', value: 'InProgress' }, { label: 'Resolved', value: 'Resolved' },
      { label: 'Closed', value: 'Closed' },
    ] },
    { key: 'priority', label: 'Priority', type: 'select', multiple: true, options: [
      { label: 'All Priorities', value: '' }, { label: 'Low', value: 'Low' },
      { label: 'Medium', value: 'Medium' }, { label: 'High', value: 'High' },
      { label: 'Critical', value: 'Critical' },
    ] },
    { key: 'category', label: 'Category', type: 'select', multiple: true, options: [
      { label: 'All Categories', value: '' }, { label: 'Billing', value: 'Billing' },
      { label: 'Service Quality', value: 'Service Quality' },
      { label: 'Worker Behavior', value: 'Worker Behavior' }, { label: 'Delay', value: 'Delay' },
      { label: 'App Issue', value: 'App Issue' }, { label: 'Other', value: 'Other' },
    ] },
    { key: 'fromDate', label: 'From Date', type: 'date' },
    { key: 'toDate', label: 'To Date', type: 'date' },
  ];

  statCards = [
    {
      title: 'Total Complaints',
      value: 0,
      icon: 'report',
      change: -15.2,
      color: 'complaints' as const,
    },
    { title: 'Open', value: 0, icon: 'folder_open', change: -8.3, color: 'bookings' as const },
    {
      title: 'Resolved Today',
      value: 0,
      icon: 'check_circle',
      change: 22.5,
      color: 'workers' as const,
    },
    {
      title: 'Avg Resolution',
      value: 'N/A' as any,
      icon: 'timer',
      change: -12,
      color: 'revenue' as const,
    },
  ];

  columns: TableColumn[] = [
    { columnDef: 'id', header: 'ID', cell: (r: any) => r.id?.substring(0, 8) || '' },
    {
      columnDef: 'customer',
      header: 'Customer',
      cell: (r: any) => r.customerName || r.customer || 'N/A',
    },
    {
      columnDef: 'category',
      header: 'Category',
      cell: (r: any) => r.category || r.complaintCategory || 'N/A',
    },
    {
      columnDef: 'booking',
      header: 'Booking',
      cell: (r: any) => r.bookingId || r.booking || 'N/A',
    },
    { columnDef: 'priority', header: 'Priority', cell: (r: any) => r.priority || 'N/A' },
    {
      columnDef: 'assignedTo',
      header: 'Assigned To',
      cell: (r: any) => r.assignedTo || r.assignee || 'N/A',
    },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.status) },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void {
    this.loadData();
  }

  async loadData(pageNumber = this.pageNumber(), pageSize = this.pageSize(), search = this.searchQuery()): Promise<void> {
    this.isLoading.set(true);
    const query: any = QueryBuilder.create().withPage(pageNumber, pageSize)
        .withSort(this.sortColumn(), this.sortDirection() as any).withSearch(search).build();

    // Append active filter params
    const filters = this.activeFilters();
    if (filters['status']) query['Status'] = filters['status'];
    if (filters['priority']) query['Priority'] = filters['priority'];
    if (filters['category']) query['ComplaintCategory'] = filters['category'];
    if (filters['fromDate']) query['FromDate'] = filters['fromDate'];
    if (filters['toDate']) query['ToDate'] = filters['toDate'];

    await this.complaintService.loadAll(query);
    this.data.set(this.complaintService.items() as any[]);
    this.totalCount.set(this.complaintService.totalCount());
    this.statCards[0].value = this.complaintService.totalCount();
    this.isLoading.set(false);
  }

  onFilterApply(filters: Record<string, any>): void {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  onFilterReset(): void { this.onFilterApply({}); }

  private getExportFilters(): ComplaintFilters {
    return { stringSearch: this.searchQuery().trim() || undefined, ...this.activeFilters() };
  }

  onExportExcel(): void {
    if (this.isExportingExcel()) return;
    this.isExportingExcel.set(true);
    this.complaintService.exportExcel(this.getExportFilters()).subscribe({
      next: () => { this.isExportingExcel.set(false); this.toast.success('Excel exported successfully.'); },
      error: err => { this.isExportingExcel.set(false); this.toast.error(err.message || 'Excel export failed.'); },
    });
  }

  onExportPdf(): void {
    if (this.isExportingPdf()) return;
    this.isExportingPdf.set(true);
    this.complaintService.exportPdf(this.getExportFilters()).subscribe({
      next: () => { this.isExportingPdf.set(false); this.toast.success('PDF exported successfully.'); },
      error: err => { this.isExportingPdf.set(false); this.toast.error(err.message || 'PDF export failed.'); },
    });
  }

  onSearch(q: string) { this.searchQuery.set(q); this.pageNumber.set(1); this.loadData(1, this.pageSize(), q); }
  onPageChange(event: PageEvent): void { this.pageSize.set(event.pageSize); this.pageNumber.set(event.pageIndex + 1); this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery()); }
  onView(i: any) { console.log('View:', i); }
  onEdit(i: any) { console.log('Edit:', i); }
  onDelete(i: any) { console.log('Delete:', i); }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
