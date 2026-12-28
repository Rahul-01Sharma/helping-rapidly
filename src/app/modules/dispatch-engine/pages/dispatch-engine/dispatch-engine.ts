import { Component, signal, inject, OnInit , computed} from '@angular/core';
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
import { DispatchFilters, DispatchService } from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { ToastService } from '../../../../services/toast.service';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';
import { FilterConfig, FilterPanel } from '../../../../shared/components/filter-panel/filter-panel';

@Component({
  selector: 'app-dispatch-engine',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, PageHeader, SearchBar, DataTable, StatCard, FilterPanel],
  templateUrl: './dispatch-engine.html',
  styleUrl: './dispatch-engine.scss',
})
export class DispatchEngine implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private dispatchService = inject(DispatchService);
  private toast = inject(ToastService);
  searchQuery = signal('');
  isLoading = signal(false);
  isExportingExcel = signal(false);
  isExportingPdf = signal(false);
  isCardLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);
  
  activeCard = signal<string>('');

  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  filterConfig: FilterConfig[] = [
    { key: 'status', label: 'Booking Status', type: 'select', multiple: true, options: [
      { label: 'All Statuses', value: '' }, { label: 'Pending', value: 0 },
      { label: 'Confirmed', value: 1 }, { label: 'Assigned', value: 2 },
      { label: 'In Progress', value: 5 }, { label: 'Completed', value: 7 },
      { label: 'Cancelled', value: 8 },
    ] },
    { key: 'matchStatus', label: 'Match Status', type: 'select', multiple: true, options: [
      { label: 'All Statuses', value: '' }, { label: 'Pending', value: 'Pending' },
      { label: 'Auto Matched', value: 'Auto Matched' }, { label: 'Manual', value: 'Manual' },
      { label: 'Failed', value: 'Failed' },
    ] },
    { key: 'serviceId', label: 'Service', type: 'select', options: [{ label: 'All Services', value: '' }] },
    { key: 'workerId', label: 'Worker', type: 'select', options: [{ label: 'All Workers', value: '' }] },
    { key: 'area', label: 'Area', type: 'text' },
    { key: 'fromDate', label: 'From Date', type: 'date' },
    { key: 'toDate', label: 'To Date', type: 'date' },
  ];

  statCards = [
    { title: 'Pending Dispatch', value: 0, icon: 'schedule', change: -8.5, color: 'complaints' as const },
    { title: 'Auto-Matched', value: 0, icon: 'auto_awesome', change: 22.3, color: 'workers' as const },
    { title: 'Manual Assign', value: 0, icon: 'person', change: -5.2, color: 'revenue' as const },
    { title: 'Avg Match Time', value: 'N/A' as any, icon: 'timer', change: -15.8, color: 'bookings' as const },
  ];
  columns: TableColumn[] = [
    { columnDef: 'booking', header: 'Booking', cell: (r: any) => r.bookingNumber || r.bookingId || r.booking || 'N/A' },
    { columnDef: 'service', header: 'Service', cell: (r: any) => r.serviceName || r.service || 'N/A' },
    { columnDef: 'area', header: 'Area', cell: (r: any) => r.snapshotCity || r.snapshotFullAddress || r.area || r.location || 'N/A' },
    { columnDef: 'matchedWorker', header: 'Matched Worker', cell: (r: any) => r.assignedWorkerName || r.matchedWorkerName || r.matchedWorker || 'N/A' },
    { columnDef: 'score', header: 'Match Score', cell: (r: any) => r.matchScore ? r.matchScore + '%' : 'N/A' },
    { columnDef: 'distance', header: 'Distance', cell: (r: any) => r.distance ? r.distance + ' km' : 'N/A' },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => this.getStatusBadge(r.status) },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void { this.loadData(); }

  getStatusBadge(status: string): { text: string; type: string } {
    return StatusColorUtil.getBadge(status);
  }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    const query = QueryBuilder.create().withPage(pageNumber, pageSize)
        .withSort(this.sortColumn(), this.sortDirection() as any).withSearch(search).build();
    
    Object.assign(query, this.activeFilters());

    await this.dispatchService.loadAll(query);
    this.data.set(this.dispatchService.items() as any[]);
    this.totalCount.set(this.dispatchService.totalCount());
    this.isLoading.set(false);
  }

  async onStatCardClick(title: string) {
    this.activeCard.set(title);
    this.isCardLoading.set(true);
    
    try {
      const matchStatus = title === 'Pending Dispatch' ? 'Pending'
        : title === 'Auto-Matched' ? 'Auto Matched' : title === 'Manual Assign' ? 'Manual' : '';
      this.onFilterApply(matchStatus ? { matchStatus } : {});
      // Ensure the loader is visible for at least a brief moment so the UI feels responsive
      await Promise.all([
        new Promise(r => setTimeout(r, 400))
      ]);
    } finally {
      this.isCardLoading.set(false);
    }
  }

  resetStatFilter() {
    this.activeCard.set('');
    this.onFilterReset();
  }

  onFilterApply(filters: Record<string, any>) {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  onFilterReset(): void { this.onFilterApply({}); }

  private getExportFilters(): DispatchFilters {
    return { stringSearch: this.searchQuery().trim() || undefined, ...this.activeFilters() };
  }

  onExportExcel(): void {
    if (this.isExportingExcel()) return;
    this.isExportingExcel.set(true);
    this.dispatchService.exportExcel(this.getExportFilters()).subscribe({
      next: () => { this.isExportingExcel.set(false); this.toast.success('Excel exported successfully.'); },
      error: err => { this.isExportingExcel.set(false); this.toast.error(err.message || 'Excel export failed.'); },
    });
  }

  onExportPdf(): void {
    if (this.isExportingPdf()) return;
    this.isExportingPdf.set(true);
    this.dispatchService.exportPdf(this.getExportFilters()).subscribe({
      next: () => { this.isExportingPdf.set(false); this.toast.success('PDF exported successfully.'); },
      error: err => { this.isExportingPdf.set(false); this.toast.error(err.message || 'PDF export failed.'); },
    });
  }

  onSearch(q: string) { this.searchQuery.set(q); this.pageNumber.set(1); this.loadData(1, this.pageSize(), q); }
  onPageChange(event: PageEvent): void { this.pageSize.set(event.pageSize); this.pageNumber.set(event.pageIndex + 1); this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery()); }
  onView(i: any) { this.toast.info('View dispatch details coming soon'); }
  onEdit(i: any) { this.toast.info('Edit dispatch coming soon'); }
  onDelete(i: any) { this.toast.info('Delete dispatch not implemented yet'); }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
