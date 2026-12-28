import { mapStatus } from '../../../shared/utils/status-filter.util';
import { Component, signal, OnInit, inject, DestroyRef , computed} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { FilterPanel, FilterConfig } from '../../../shared/components/filter-panel/filter-panel';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';

import { PageHeader } from '../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../shared/tables/data-table/data-table';
import { sortRows } from '../../../shared/utils/table-sort.util';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { SupplierRequestFilters, SupplierRequestsService } from '../services/supplier-requests';
import { SupplierRequestDialog } from '../dialogs/supplier-request-dialog';
import { ToastService } from '../../../services/toast.service';
import { StatusColorUtil } from '../../../shared/utils/status-color.util';

@Component({
  selector: 'app-supplier-requests-list',
  standalone: true,
  imports: [
    MatCardModule, 
    MatDialogModule, 
    PageHeader, 
    DataTable, 
    StatCard,
    SearchBar,
    FilterPanel
  ],
  templateUrl: './supplier-requests-list.html',
  styleUrl: './supplier-requests-list.scss',
})
export class SupplierRequestsList implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private service = inject(SupplierRequestsService);
  private dialog = inject(MatDialog);
  private destroyRef = inject(DestroyRef);
  private toast = inject(ToastService);
  private listRequest?: Subscription;

  isLoading = signal(false);
  isExportingExcel = signal(false);
  isExportingPdf = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  statCards = [
    { title: 'Total Requests', value: 0, icon: 'list_alt', change: 0, color: 'customers' as const },
    { title: 'Pending', value: 0, icon: 'pending', change: 0, color: 'complaints' as const },
    { title: 'Accepted', value: 0, icon: 'check_circle', change: 0, color: 'workers' as const },
  ];

  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchTerm() || '') !== ''; });

  searchTerm = signal('');
  filterConfig: FilterConfig[] = [{
    key: 'status', label: 'Status', type: 'select', multiple: true, options: [
      { label: 'All Statuses', value: '' },
      { label: 'Pending', value: 0 },
      { label: 'Accepted', value: 1 },
      { label: 'Rejected', value: 2 }
    ]
  }];

  columns: TableColumn[] = [];
  data = signal<any[]>([]);

  ngOnInit(): void {
    this.initColumns();
    this.loadStats();
    this.loadData();
  }

  private initColumns(): void {
    this.columns = [
      { columnDef: 'workerName', header: 'Worker', cell: (r: any) => r.workerName || 'Unknown' },
      { columnDef: 'serviceZoneName', header: 'Zone', cell: (r: any) => r.serviceZoneName || 'Unknown' },
      { columnDef: 'itemsCount', header: 'Items', sortValue: (r: any) => r.items?.length || 0, cell: (r: any) => `${r.items?.length || 0} items` },
      { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.status, this.getStatusText(r.status)) },
      { columnDef: 'acceptedBy', header: 'Accepted By', cell: (r: any) => r.acceptedBySupplierName || '-' },
      { columnDef: 'createdOn', header: 'Requested On', sortValue: (r: any) => (r.createdOn ? new Date(r.createdOn).getTime() : null), cell: (r: any) => new Date(r.createdOn).toLocaleDateString() },
    ];
  }

  private getStatusText(status: number | string): string {
    switch (String(status).toLowerCase()) {
      case '0': case 'pending': return 'Pending';
      case '1': case 'accepted': return 'Accepted';
      case '2': case 'rejected': return 'Rejected';
      default: return 'Unknown';
    }
  }

  loadStats(): void {
    this.service.getStats().subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.statCards[0].value = res.data.totalRequests;
          this.statCards[1].value = res.data.pendingRequests;
          this.statCards[2].value = res.data.acceptedRequests;
        }
      },
      error: (err) => console.error('Failed to load stats:', err)
    });
  }

  loadData(): void {
    this.listRequest?.unsubscribe();
    this.isLoading.set(true);
    this.listRequest = this.service.getAllRequests(
      this.pageNumber(), this.pageSize(), this.activeFilters()['status'], this.searchTerm().trim()
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.data.set(sortRows(res.data.data || [], this.columns, this.sortColumn(), this.sortDirection()));
          this.totalCount.set(res.data.totalCount);
        } else {
          this.data.set([]);
          this.totalCount.set(0);
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load requests:', err);
        this.data.set([]);
        this.totalCount.set(0);
        this.isLoading.set(false);
      }
    });
  }

  onFilterApply(filters: Record<string, any>): void {
    const status = mapStatus(filters['status'], value => [0, 1, 2].includes(Number(value)) ? Number(value) : undefined);
    this.activeFilters.set(status != null ? { status } : {});
    this.pageNumber.set(1);
    this.loadData();
  }

  onFilterReset(): void {
    this.activeFilters.set({});
    this.pageNumber.set(1);
    this.loadData();
  }

  onSearch(q: string) {
    this.searchTerm.set(q);
    this.pageNumber.set(1);
    this.loadData();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.loadData();
  }

  private getExportFilters(): SupplierRequestFilters {
    const status = this.activeFilters()['status'];
    const stringSearch = this.searchTerm().trim();
    return {
      ...(status != null ? { status } : {}),
      ...(stringSearch ? { stringSearch } : {}),
    };
  }

  onExportExcel(): void {
    if (this.isExportingExcel()) return;
    this.isExportingExcel.set(true);
    this.service.exportExcel(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
    });
  }

  onExportPdf(): void {
    if (this.isExportingPdf()) return;
    this.isExportingPdf.set(true);
    this.service.exportPdf(this.getExportFilters()).subscribe({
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
      return;
    }
    this.toast.error(err.error?.messages?.join(', ') || err.message || 'Export failed.');
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(SupplierRequestDialog, {
      width: '600px',
      maxWidth: '95vw',
      data: { request: row, readOnly: false }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.updated) {
        this.loadData();
        this.loadStats();
      }
    });
  }

  onView(row: any): void {
    this.dialog.open(SupplierRequestDialog, {
      width: '600px',
      maxWidth: '95vw',
      data: { request: row, readOnly: true }
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort. The requests API has no sort option,
    // so the rows of the current page are re-ordered on screen.
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    if (event.direction) {
      this.data.set(sortRows(this.data(), this.columns, this.sortColumn(), this.sortDirection()));
    } else {
      this.loadData(); // restore the API's default order
    }
  }

}
