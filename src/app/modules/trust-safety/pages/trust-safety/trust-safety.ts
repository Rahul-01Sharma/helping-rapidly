import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { statusValues, mapStatus } from '../../../../shared/utils/status-filter.util';
import { Component, signal, inject, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { AdminComplaintApiService } from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { ToastService } from '../../../../services/toast.service';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-trust-safety',
  standalone: true,
  imports: [FilterPanel, MatCardModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, PageHeader, SearchBar, DataTable, StatCard],
  templateUrl: './trust-safety.html',
  styleUrl: './trust-safety.scss',
})
export class TrustSafety implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private complaintService = inject(AdminComplaintApiService);
  readonly filterConfig: FilterConfig[] = [
    {key: 'status',label: 'Verification Status',type: 'select',multiple: true,options: [{value: 'Verified',label: 'Verified'},{value: 'Pending',label: 'Pending'},{value: 'Rejected',label: 'Rejected'},{value: 'Flagged',label: 'Flagged'}]},
    {key: 'workerId',label: 'Worker',type: 'select',multiple: false,options: [{value: '',label: 'All Workers'}]},
    {key: 'aadhaarStatus',label: 'Aadhaar Status',type: 'select',multiple: true,options: [{value: 'Verified',label: 'Verified'},{value: 'Pending',label: 'Pending'}]},
    {key: 'policeCheck',label: 'Police Check',type: 'select',multiple: true,options: [{value: 'Clear',label: 'Clear'},{value: 'Pending',label: 'Pending'},{value: 'Flagged',label: 'Flagged'}]},
    {key: 'skillCert',label: 'Skill Certificate',type: 'select',multiple: true,options: [{value: 'Verified',label: 'Verified'},{value: 'Missing',label: 'Missing'}]},
    {key: 'backgroundCheck',label: 'Background Check',type: 'select',multiple: true,options: [{value: 'Clear',label: 'Clear'},{value: 'In Progress',label: 'In Progress'}]},
    {key: 'fromDate',label: 'From Date',type: 'date'},
    {key: 'toDate',label: 'To Date',type: 'date'}
  ];
  readonly sharedFilters = signal<Record<string, any>>({});

    onSharedFilters(filters: Record<string, any>): void {
    this.sharedFilters.set(filters);
    this.appliedFilters = filters;
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  private toast = inject(ToastService);
  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  appliedFilters: any = {};
  isFiltersExpanded = signal(false);

  statCards = [
    { title: 'Total Complaints', value: 0, icon: 'warning', change: 0, color: 'workers' as const },
    { title: 'Open', value: 0, icon: 'pending', change: 0, color: 'revenue' as const },
    { title: 'In Progress', value: 0, icon: 'autorenew', change: 0, color: 'bookings' as const },
    { title: 'Resolved', value: 0, icon: 'check_circle', change: 0, color: 'success' as const },
  ];

  columns: TableColumn[] = [
    { columnDef: 'ticketNumber', header: 'Reference', cell: (r: any) => r.ticketNumber || r.id?.substring(0, 8) || 'N/A' },
    { columnDef: 'type', header: 'Type', cell: (r: any) => this.getComplaintTypeName(r.complaintType) },
    { columnDef: 'customer', header: 'Customer', cell: (r: any) => r.customerId?.substring(0, 8) || 'N/A' },
    { columnDef: 'worker', header: 'Worker', cell: (r: any) => r.workerId?.substring(0, 8) || 'N/A' },
    { columnDef: 'created', header: 'Reported On', cell: (r: any) => r.createdOn ? new Date(r.createdOn).toLocaleDateString() : 'N/A' },
    { columnDef: 'priority', header: 'Priority', isBadge: true, cell: (r: any) => this.getPriorityBadge(r.priority) },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => this.getStatusBadge(r.status) },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void { this.loadData(); }

  getComplaintTypeName(type: number): string {
    switch (type) {
      case 1: return 'Service Quality';
      case 2: return 'Worker Behavior';
      case 3: return 'Property Damage';
      case 4: return 'Payment Issue';
      case 5: return 'Other';
      default: return 'Unknown';
    }
  }

  getPriorityBadge(priority: number): { text: string; type: string } {
    switch (priority) {
      case 1: return { text: 'Low', type: 'bg-gray-100 text-gray-800' };
      case 2: return { text: 'Medium', type: 'bg-yellow-100 text-yellow-800' };
      case 3: return { text: 'High', type: 'bg-orange-100 text-orange-800' };
      case 4: return { text: 'Critical', type: 'bg-red-100 text-red-800' };
      default: return { text: 'Unknown', type: 'bg-gray-100 text-gray-800' };
    }
  }

  getStatusBadge(status: number): { text: string; type: string } {
    switch (status) {
      case 1: return { text: 'Open', type: 'bg-blue-100 text-blue-800' };
      case 2: return { text: 'In Progress', type: 'bg-yellow-100 text-yellow-800' };
      case 3: return { text: 'Resolved', type: 'bg-green-100 text-green-800' };
      case 4: return { text: 'Closed', type: 'bg-gray-100 text-gray-800' };
      case 5: return { text: 'Escalated', type: 'bg-red-100 text-red-800' };
      default: return { text: 'Unknown', type: 'bg-gray-100 text-gray-800' };
    }
  }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    const query = QueryBuilder.create().withPage(pageNumber, pageSize)
        .withSort(this.sortColumn(), this.sortDirection() as any).withSearch(search).build();
    
    // Add filters if needed
    if (this.appliedFilters.status !== undefined && this.appliedFilters.status !== '') query['status'] = this.appliedFilters.status;

    await this.complaintService.loadAll(query);
    const items = this.complaintService.items() as any[];
    this.data.set(items);
    this.totalCount.set(this.complaintService.totalCount());

    // Update stats
    this.statCards[0].value = this.complaintService.totalCount();
    this.statCards[1].value = items.filter((i: any) => i.status === 1).length;
    this.statCards[2].value = items.filter((i: any) => i.status === 2).length;
    this.statCards[3].value = items.filter((i: any) => i.status === 3).length;

    this.isLoading.set(false);
  }

  toggleFilters(): void {
    this.isFiltersExpanded.set(!this.isFiltersExpanded());
  }

  onSearch(q: string) { this.searchQuery.set(q); this.pageNumber.set(1); this.loadData(1, this.pageSize(), q); }
  onPageChange(event: PageEvent): void { this.pageSize.set(event.pageSize); this.pageNumber.set(event.pageIndex + 1); this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery()); }
  onView(i: any) { this.toast.info('View details coming soon'); }
  onEdit(i: any) { this.toast.info('Edit details coming soon'); }
  onDelete(i: any) { this.toast.info('Delete not implemented yet'); }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }
}

