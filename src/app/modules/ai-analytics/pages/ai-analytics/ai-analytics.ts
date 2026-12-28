import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { matchesStatus, statusValues, mapStatus } from '../../../../shared/utils/status-filter.util';
import { Component, signal, inject, OnInit } from '@angular/core';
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
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { AiInsightDialog } from '../../dialogs/ai-insight-dialog';
import { AiAnalyticsApiService } from '../../../../services/api-services';

@Component({
  selector: 'app-ai-analytics',
  standalone: true,
  imports: [FilterPanel,
    MatCardModule, MatIconModule, MatButtonModule, MatDialogModule,
    MatFormFieldModule, MatSelectModule, MatInputModule, FormsModule,
    PageHeader, SearchBar, DataTable, StatCard
  ],
  templateUrl: './ai-analytics.html',
  styleUrl: './ai-analytics.scss',
})
export class AiAnalytics implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  readonly filterConfig: FilterConfig[] = [
    {key: 'status',label: 'Status',type: 'select',multiple: true,options: [{value: 'Active',label: 'Active'},{value: 'Reviewed',label: 'Reviewed'},{value: 'Dismissed',label: 'Dismissed'}]},
    {key: 'type',label: 'Insight Type',type: 'select',multiple: true,options: [{value: 'Demand Forecast',label: 'Demand Forecast'},{value: 'Anomaly Detection',label: 'Anomaly Detection'},{value: 'Revenue Forecast',label: 'Revenue Forecast'},{value: 'Worker Performance',label: 'Worker Performance'},{value: 'Churn Prediction',label: 'Churn Prediction'},{value: 'Pricing Insight',label: 'Pricing Insight'}]},
    {key: 'impact',label: 'Impact',type: 'select',multiple: true,options: [{value: 'High',label: 'High'},{value: 'Medium',label: 'Medium'},{value: 'Low',label: 'Low'}]},
    {key: 'fromDate',label: 'From Date',type: 'date'},
    {key: 'toDate',label: 'To Date',type: 'date'}
  ];
  readonly sharedFilters = signal<Record<string, any>>({});

  onSharedFilters(filters: Record<string, any>): void {
    this.sharedFilters.set(filters);
    this.pendingStatus.set(filters['status'] ?? '');
    this.pendingType.set(filters['type'] ?? '');
    this.pendingImpact.set(filters['impact'] ?? '');
    this.pendingFromDate.set(filters['fromDate'] ?? '');
    this.pendingToDate.set(filters['toDate'] ?? '');
    this.applyFilters();
  }

  private dialog = inject(MatDialog);
  private api = inject(AiAnalyticsApiService);

  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  // Filter panel
  isFiltersExpanded = signal(false);
  toggleFilters() { this.isFiltersExpanded.set(!this.isFiltersExpanded()); }

  readonly statusValues = statusValues;
  pendingStatus = signal<string | string[]>('');
  pendingType = signal<string | string[]>('');
  pendingImpact = signal<string | string[]>('');
  pendingFromDate = signal<string>('');
  pendingToDate = signal<string>('');

  appliedFilters: any = {};

  statCards = [
    { title: 'Total Bookings', value: 0, icon: 'insights', change: 0, color: 'revenue' as const },
    { title: 'Total Revenue', value: 'N/A' as any, icon: 'precision_manufacturing', change: 0, color: 'workers' as const },
    { title: 'Active Workers', value: 0, icon: 'error_outline', change: 0, color: 'complaints' as const },
    { title: 'Customers', value: 0 as any, icon: 'trending_up', change: 0, color: 'bookings' as const },
  ];

  columns: TableColumn[] = [
    { columnDef: 'id', header: 'ID', cell: (r: any) => r.id?.substring(0, 8) || '' },
    { columnDef: 'type', header: 'Insight Type', cell: (r: any) => r.type || 'N/A' },
    { columnDef: 'description', header: 'Description', cell: (r: any) => r.description || 'N/A' },
    { columnDef: 'confidence', header: 'Confidence', cell: (r: any) => r.confidence ? r.confidence + '%' : 'N/A' },
    { columnDef: 'impact', header: 'Impact', cell: (r: any) => r.impact || 'N/A' },
    { columnDef: 'generatedAt', header: 'Generated', cell: (r: any) => r.generatedAt ? new Date(r.generatedAt).toLocaleDateString() : 'N/A' },
    { columnDef: 'status', header: 'Status', cell: (r: any) => r.status || 'N/A' },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void { this.loadData(); }

  async loadData(): Promise<void> {
    this.isLoading.set(true);
    try {
      const query = {
        ...this.appliedFilters
      };
      
      const dashboard = await this.api.getDashboard(query);
      if (dashboard) {
        this.statCards[0].title = 'Total Bookings';
        this.statCards[0].value = dashboard.totalBookings ?? 0;
        this.statCards[1].title = 'Total Revenue';
        this.statCards[1].value = dashboard.totalRevenue ?? 0;
        this.statCards[2].title = 'Active Workers';
        this.statCards[2].value = dashboard.activeWorkers ?? 0;
        this.statCards[3].title = 'Total Customers';
        this.statCards[3].value = dashboard.totalCustomers ?? 0;

        let items = dashboard.insights || [];
        const search = this.searchQuery().toLowerCase();
        if (search) items = items.filter((i: any) =>
          i.id?.toLowerCase().includes(search) ||
          (i.type || '').toLowerCase().includes(search) ||
          (i.description || '').toLowerCase().includes(search)
        );
        
        this.totalCount.set(items.length);
        const startIdx = (this.pageNumber() - 1) * this.pageSize();
        this.data.set(items.slice(startIdx, startIdx + this.pageSize()));
      }
    } catch (error) {
      console.error('Failed to load analytics dashboard', error);
      this.data.set([]);
      this.totalCount.set(0);
    } finally {
      this.isLoading.set(false);
    }
  }

  applyFilters(): void {
    this.appliedFilters = {
      status: this.pendingStatus(),
      type: mapStatus(this.pendingType(), value => value),
      impact: mapStatus(this.pendingImpact(), value => value),
      fromDate: this.pendingFromDate(),
      toDate: this.pendingToDate()
    };
    this.pageNumber.set(1);
    this.loadData();
  }

  resetFilters(): void {
    this.pendingStatus.set('');
    this.pendingType.set('');
    this.pendingImpact.set('');
    this.pendingFromDate.set('');
    this.pendingToDate.set('');
    this.appliedFilters = {};
    this.pageNumber.set(1);
    this.loadData();
  }

  onDateChange(type: 'from' | 'to', event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    if (type === 'from') this.pendingFromDate.set(val);
    else this.pendingToDate.set(val);
  }

  onSearch(q: string) { this.searchQuery.set(q); this.pageNumber.set(1); this.loadData(); }
  onPageChange(event: PageEvent): void { this.pageSize.set(event.pageSize); this.pageNumber.set(event.pageIndex + 1); this.loadData(); }

  onAdd() {
    const dialogRef = this.dialog.open(AiInsightDialog, { width: '600px', data: {} });
    dialogRef.afterClosed().subscribe(result => {
      if (result?.action === 'save') {
        this.loadData();
      }
    });
  }

  onEdit(item: any) {
    const dialogRef = this.dialog.open(AiInsightDialog, { width: '600px', data: { insight: item } });
    dialogRef.afterClosed().subscribe(result => {
      if (result?.action === 'save') {
        this.loadData();
      }
    });
  }

  onView(item: any) {
    this.dialog.open(AiInsightDialog, { width: '600px', data: { insight: item, isViewMode: true } });
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
