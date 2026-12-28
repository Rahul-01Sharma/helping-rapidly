import { matchesStatus } from '../../../../shared/utils/status-filter.util';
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
import { sortRows } from '../../../../shared/utils/table-sort.util';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { getLocalItems, COMMAND_CENTER_SEED } from '../../../../services/api-services';
import { ToastService } from '../../../../services/toast.service';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { CommandCenterDialog } from '../../dialogs/command-center-dialog';

@Component({
  selector: 'app-command-center',
  standalone: true,
  imports: [
    MatCardModule, MatIconModule, MatButtonModule, MatDialogModule,
    MatFormFieldModule, MatSelectModule, MatInputModule, FormsModule,
    PageHeader, SearchBar, DataTable, StatCard, FilterPanel
  ],
  templateUrl: './command-center.html',
  styleUrl: './command-center.scss',
})
export class CommandCenter implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private toast = inject(ToastService);
  private dialog = inject(MatDialog);

  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  activeFilters = signal<Record<string, any>>({});
  filterConfig: FilterConfig[] = [
    { key: 'region', label: 'Region', type: 'select', multiple: true, options: [
      { label: 'All Regions', value: '' },
      ...['North Zone', 'South Zone', 'East Zone', 'West Zone'].map(value => ({ label: value, value })),
    ] },
    { key: 'state', label: 'State', type: 'text' },
    { key: 'status', label: 'Status', type: 'select', multiple: true, options: [
      { label: 'All Statuses', value: '' },
      ...['Normal', 'Warning', 'Critical'].map(value => ({ label: value, value })),
    ] },
  ];

  statCards = [
    { title: 'Active Operations', value: 0, icon: 'monitoring', change: 0, color: 'revenue' as const },
    { title: 'States Active', value: 0, icon: 'map', change: 0, color: 'bookings' as const },
    { title: 'Live Workers', value: 0, icon: 'engineering', change: 0, color: 'workers' as const },
    { title: 'Alerts', value: 0, icon: 'notifications_active', change: 0, color: 'complaints' as const },
  ];

  columns: TableColumn[] = [
    { columnDef: 'region', header: 'Region', cell: (r: any) => r.region || 'N/A' },
    { columnDef: 'state', header: 'State', cell: (r: any) => r.state || 'N/A' },
    { columnDef: 'activeWorkers', header: 'Active Workers', cell: (r: any) => r.activeWorkers ?? 'â€”' },
    { columnDef: 'ongoingJobs', header: 'Ongoing Jobs', cell: (r: any) => r.ongoingJobs ?? 'â€”' },
    { columnDef: 'revenue', header: 'Today Revenue', cell: (r: any) => r.revenue || r.todayRevenue || 'N/A' },
    { columnDef: 'bookings', header: 'Bookings', cell: (r: any) => r.bookings ?? 'â€”' },
    { columnDef: 'alerts', header: 'Alerts', cell: (r: any) => r.alerts ?? 0 },
    { columnDef: 'status', header: 'Status', cell: (r: any) => r.status || 'Normal' },
  ];

  data = signal<any[]>([]);

  rawData: any[] = [];

  ngOnInit(): void {
    this.loadData();
  }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    
    // In our mock pattern, get local items to perform client-side filtering
    this.rawData = getLocalItems('command_center_db', COMMAND_CENTER_SEED);
    
    // Update stat cards based on local seed (before filtering)
    this.statCards[0].value = this.rawData.length;
    this.statCards[1].value = new Set(this.rawData.map(r => r.state)).size;
    this.statCards[2].value = this.rawData.reduce((acc, r) => acc + (r.activeWorkers || 0), 0);
    this.statCards[3].value = this.rawData.reduce((acc, r) => acc + (r.alerts || 0), 0);

    this.applyLocalFilters();
    this.isLoading.set(false);
  }

  applyLocalFilters(): void {
    let items = [...this.rawData];
    const f = this.activeFilters();
    const search = this.searchQuery().toLowerCase();
    
    if (search) {
      items = items.filter(i =>
        (i.region || '').toLowerCase().includes(search) ||
        (i.state || '').toLowerCase().includes(search) ||
        (i.status || '').toLowerCase().includes(search)
      );
    }
    
    if (f['region']) items = items.filter(i => matchesStatus(i.region, f['region']));
    if (f['state']) {
      const stateQuery = f['state'].trim().toLowerCase();
      items = items.filter(i => (i.state || '').toLowerCase().includes(stateQuery));
    }
    if (f['status']) items = items.filter(i => matchesStatus(i.status, f['status']));

    this.totalCount.set(items.length);
    items = sortRows(items, this.columns, this.sortColumn(), this.sortDirection());
    const startIdx = (this.pageNumber() - 1) * this.pageSize();
    this.data.set(items.slice(startIdx, startIdx + this.pageSize()));
  }

  applyFilters(filters: Record<string, any>): void {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  resetFilters(): void {
    this.activeFilters.set({});
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  onSearch(q: string) {
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.applyLocalFilters();
  }

  onAdd() {
    const dialogRef = this.dialog.open(CommandCenterDialog, { width: '600px', data: {} });
    dialogRef.afterClosed().subscribe(result => {
      if (result?.action === 'save') {
        const newItem = { ...result.data, id: 'cc-' + (this.rawData.length + 1) };
        this.persistOperations([newItem, ...this.rawData], 'Operation created successfully.');
      }
    });
  }

  onEdit(item: any) {
    const dialogRef = this.dialog.open(CommandCenterDialog, { width: '600px', data: { operation: item } });
    dialogRef.afterClosed().subscribe(result => {
      if (result?.action === 'save') {
        const idx = this.rawData.findIndex(i => i.id === item.id);
        if (idx > -1) {
          const updated = this.rawData.map((operation, index) => index === idx
            ? { ...operation, ...result.data } : operation);
          this.persistOperations(updated, 'Operation updated successfully.');
        } else {
          this.toast.error('Operation not found. Please refresh and try again.');
        }
      }
    });
  }

  onView(item: any) {
    this.dialog.open(CommandCenterDialog, { width: '600px', data: { operation: item, isViewMode: true } });
  }

  onDelete(item: any) {
    const idx = this.rawData.findIndex(i => i.id === item.id);
    if (idx > -1) {
      this.persistOperations(this.rawData.filter((_, index) => index !== idx), 'Operation deleted successfully.');
    } else {
      this.toast.error('Operation not found. Please refresh and try again.');
    }
  }

  private persistOperations(items: any[], successMessage: string): void {
    try {
      // Persist first so a storage failure does not leave the displayed data changed.
      localStorage.setItem('command_center_db', JSON.stringify(items));
      this.loadData();
      this.toast.success(successMessage);
    } catch {
      this.toast.error('Unable to save changes. Please try again.');
    }
  }

  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort.
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

}
