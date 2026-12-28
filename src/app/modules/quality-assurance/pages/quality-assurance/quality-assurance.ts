import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { statusValues, mapStatus } from '../../../../shared/utils/status-filter.util';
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
import { QaService } from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { QaDialog } from '../../dialogs/qa-dialog/qa-dialog';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';

@Component({
  selector: 'app-quality-assurance',
  standalone: true,
  imports: [FilterPanel,
    MatCardModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatSelectModule, MatInputModule, FormsModule,
    PageHeader, SearchBar, DataTable, StatCard
  ],
  templateUrl: './quality-assurance.html',
  styleUrl: './quality-assurance.scss',
})
export class QualityAssurance implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  readonly filterConfig: FilterConfig[] = [
    {key: 'status',label: 'Status',type: 'select',multiple: true,options: [{value: 'Passed',label: 'Passed'},{value: 'Failed',label: 'Failed'}]},
    {key: 'inspector',label: 'Inspector',type: 'text'},
    {key: 'worker',label: 'Worker',type: 'text'},
    {key: 'fromDate',label: 'From Date',type: 'date'},
    {key: 'toDate',label: 'To Date',type: 'date'}
  ];
  readonly sharedFilters = signal<Record<string, any>>({});

  onSharedFilters(filters: Record<string, any>): void {
    this.sharedFilters.set(filters);
    this.pendingStatus.set(filters['status'] ?? '');
    this.pendingInspector.set(filters['inspector'] ?? '');
    this.pendingWorker.set(filters['worker'] ?? '');
    this.pendingFromDate.set(filters['fromDate'] ?? '');
    this.pendingToDate.set(filters['toDate'] ?? '');
    this.applyFilters();
  }

  private qaService = inject(QaService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  // Filter panel
  isFiltersExpanded = signal(false);
  toggleFilters() { this.isFiltersExpanded.set(!this.isFiltersExpanded()); }

  // Pending filter signals
  readonly statusValues = statusValues;
  pendingStatus = signal<string | string[]>('');
  pendingInspector = signal<string>('');
  pendingWorker = signal<string>('');
  pendingFromDate = signal<string>('');
  pendingToDate = signal<string>('');

  // Applied filters
  appliedStatus = signal<string | string[]>('');
  appliedInspector = signal<string>('');
  appliedWorker = signal<string>('');
  appliedFromDate = signal<string>('');
  appliedToDate = signal<string>('');

  statCards = [
    { title: 'Inspections (MTD)', value: 0, icon: 'fact_check', change: 12.5, color: 'bookings' as const },
    { title: 'Passed', value: 0, icon: 'check_circle', change: 8.3, color: 'workers' as const },
    { title: 'Failed', value: 0, icon: 'cancel', change: -22.5, color: 'complaints' as const },
    { title: 'Avg Score', value: 'N/A' as any, icon: 'grade', change: 3.2, color: 'revenue' as const },
  ];

  columns: TableColumn[] = [
    { columnDef: 'id', header: 'Inspection #', cell: (r: any) => r.id?.substring(0, 8) || '' },
    { columnDef: 'booking', header: 'Booking', cell: (r: any) => r.bookingId || r.booking || 'N/A' },
    { columnDef: 'inspector', header: 'Inspector', cell: (r: any) => r.inspectorName || r.inspector || 'N/A' },
    { columnDef: 'worker', header: 'Worker', cell: (r: any) => r.workerName || r.worker || 'N/A' },
    { columnDef: 'score', header: 'Score', cell: (r: any) => r.score ? r.score + '/100' : 'N/A' },
    { columnDef: 'issues', header: 'Issues', cell: (r: any) => r.issues || 'None' },
    { columnDef: 'date', header: 'Date', cell: (r: any) => (r.inspectionDate || r.date) ? new Date(r.inspectionDate || r.date).toLocaleDateString() : 'N/A' },
    { columnDef: 'status', header: 'Status', cell: (r: any) => r.status || 'N/A' },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void { this.loadData(); }

  async loadData(pageNumber = this.pageNumber(), pageSize = this.pageSize(), search = this.searchQuery()): Promise<void> {
    this.isLoading.set(true);
    const query: any = QueryBuilder.create().withPage(pageNumber, pageSize)
        .withSort(this.sortColumn(), this.sortDirection() as any).withSearch(search).build();

    if (this.appliedStatus()) query['status'] = mapStatus(this.appliedStatus(), value => value);
    if (this.appliedInspector()) query['inspector'] = this.appliedInspector();
    if (this.appliedWorker()) query['worker'] = this.appliedWorker();
    if (this.appliedFromDate()) query['fromDate'] = this.appliedFromDate();
    if (this.appliedToDate()) query['toDate'] = this.appliedToDate();

    await this.qaService.loadAll(query);
    this.data.set(this.qaService.items() as any[]);
    this.totalCount.set(this.qaService.totalCount());

    const allItems = this.qaService.items() as any[];
    this.statCards[0].value = this.qaService.totalCount();
    this.statCards[1].value = allItems.filter(i => i.status === 'Passed').length;
    this.statCards[2].value = allItems.filter(i => i.status === 'Failed').length;
    const scores = allItems.filter(i => i.score).map(i => i.score);
    this.statCards[3].value = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) + '/100' as any : 'N/A' as any;

    this.isLoading.set(false);
  }

  applyFilters(): void {
    this.appliedStatus.set(this.pendingStatus());
    this.appliedInspector.set(this.pendingInspector());
    this.appliedWorker.set(this.pendingWorker());
    this.appliedFromDate.set(this.pendingFromDate());
    this.appliedToDate.set(this.pendingToDate());
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  resetFilters(): void {
    this.pendingStatus.set('');
    this.pendingInspector.set('');
    this.pendingWorker.set('');
    this.pendingFromDate.set('');
    this.pendingToDate.set('');
    this.appliedStatus.set('');
    this.appliedInspector.set('');
    this.appliedWorker.set('');
    this.appliedFromDate.set('');
    this.appliedToDate.set('');
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  onDateChange(type: 'from' | 'to', event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    if (type === 'from') this.pendingFromDate.set(val);
    else this.pendingToDate.set(val);
  }

  onSearch(q: string) { this.searchQuery.set(q); this.pageNumber.set(1); this.loadData(1, this.pageSize(), q); }
  onPageChange(event: PageEvent): void { this.pageSize.set(event.pageSize); this.pageNumber.set(event.pageIndex + 1); this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery()); }
  onView(i: any) {
    this.dialog.open(QaDialog, {
      width: '600px',
      data: { mode: 'view', item: i }
    });
  }

  onAdd() {
    const dialogRef = this.dialog.open(QaDialog, {
      width: '600px',
      data: { mode: 'add' }
    });

    dialogRef.afterClosed().subscribe(async result => {
      if (result) {
        try {
          await this.qaService.create(result);
          this.snackBar.open('Inspection created successfully', 'Close', { duration: 3000 });
          this.loadData();
        } catch (error) {
          this.snackBar.open('Failed to create inspection', 'Close', { duration: 3000 });
        }
      }
    });
  }

  onEdit(i: any) {
    const dialogRef = this.dialog.open(QaDialog, {
      width: '600px',
      data: { mode: 'edit', item: i }
    });

    dialogRef.afterClosed().subscribe(async result => {
      if (result) {
        try {
          await this.qaService.update(i.id, result);
          this.snackBar.open('Inspection updated successfully', 'Close', { duration: 3000 });
          this.loadData();
        } catch (error) {
          this.snackBar.open('Failed to update inspection', 'Close', { duration: 3000 });
        }
      }
    });
  }

  onDelete(i: any) {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Inspection',
        message: 'Are you sure you want to delete this inspection?',
        itemName: i.id
      }
    });

    dialogRef.afterClosed().subscribe(async result => {
      if (result) {
        try {
          await this.qaService.delete(i.id);
          this.snackBar.open('Inspection deleted successfully', 'Close', { duration: 3000 });
          this.loadData();
        } catch (error) {
          this.snackBar.open('Failed to delete inspection', 'Close', { duration: 3000 });
        }
      }
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
