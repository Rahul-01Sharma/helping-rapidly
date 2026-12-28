import { Component, signal, inject, OnInit , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { CustomerDetailsDialog } from '../../dialogs/customer-details-dialog';
import { ToastService } from '../../../../services/toast.service';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { UserService } from '../../../../services/user.service';
import { UserDialog } from '../../../employee-management/dialogs/user-dialog';
import { CustomerApiService, CustomerFilters } from '../../../../services/customer-api.service';

@Component({
  selector: 'app-customer-management',
  standalone: true,
  imports: [
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    PageHeader,
    SearchBar,
    FilterPanel,
    DataTable,
    StatCard,
  ],
  templateUrl: './customer-management.html',
  styleUrl: './customer-management.scss',
})
export class CustomerManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private customerService = inject(CustomerApiService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  private userService = inject(UserService);
  activeCard = signal<string>('');
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  searchQuery = signal('');
  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  filterConfig: FilterConfig[] = [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Active', value: 'Active' },
        { label: 'Inactive', value: 'Inactive' },
      ],
    },
    { key: 'location', label: 'Location', type: 'text' },
    {
      key: 'emailStatus',
      label: 'Email Status',
      type: 'select', multiple: true,
      options: [
        { label: 'Has Email', value: 'Has Email' },
        { label: 'Pending', value: 'Pending' },
      ],
    },
  ];
  isLoading = signal(false);
  isCardLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  statCards = [
    {
      title: 'Total Customers',
      value: 0,
      icon: 'people',
      change: 0,
      color: 'customers' as const,
    },
    { title: 'Active', value: 0, icon: 'person', change: 0, color: 'workers' as const },
    {
      title: 'New This Month',
      value: 0,
      icon: 'person_add',
      change: 0,
      color: 'bookings' as const,
    },
    { title: 'Premium/AMC', value: 0, icon: 'star', change: 0, color: 'revenue' as const },
  ];
  columns: TableColumn[] = [
    { columnDef: 'id', header: 'ID', cell: (r: any) => r.id?.substring(0, 8) || '' },
    {
      columnDef: 'name',
      header: 'Name',
      cell: (r: any) => (r.firstName || '') + ' ' + (r.lastName || ''),
    },
    { columnDef: 'phone', header: 'Phone', cell: (r: any) => r.phoneNumber || '—' },
    { columnDef: 'email', header: 'Email', cell: (r: any) => r.email || '', isEmail: true },
    { columnDef: 'bookings', header: 'Bookings', cell: (r: any) => r.totalBookings ?? 0 },
    {
      columnDef: 'spent',
      header: 'Total Spent',
      cell: (r: any) => (r.totalSpend ? `₹${r.totalSpend.toLocaleString('en-IN')}` : '₹0'),
    },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void {
    this.loadData();
  }

  // FIND the entire existing loadData(...) method and REPLACE with:

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    
    const builder = QueryBuilder.create()
      .withPage(pageNumber, pageSize)
        .withSort(this.sortColumn(), this.sortDirection() as any)
      .withSearch(search);

    const currentCard = this.activeCard();
    if (currentCard === 'Active') {
      builder.withFilter('IsActive', true);
    } else if (currentCard === 'New This Month') {
      // Ignoring for now since this is UI-driven only
    } else if (currentCard === 'Premium/AMC') {
      // Ignoring for now
    }
    
    const panelFilters = this.activeFilters();
    if (panelFilters['status']) {
      const wantActive = panelFilters['status'] === 'Active';
      builder.withFilter('IsActive', wantActive);
    }
    if (panelFilters['emailStatus']) {
      builder.withFilter('EmailStatus', panelFilters['emailStatus']);
    }
    if (panelFilters['role']) {
      builder.withFilter('Role', panelFilters['role']);
    }
    if (panelFilters['location']) {
      builder.withFilter('Location', panelFilters['location']);
    }

    try {
      const query = builder.build();
      await this.customerService.loadAll(query);
      
      this.data.set(this.customerService.items() as any[]);
      const count = this.customerService.totalCount();
      this.totalCount.set(count);
      this.statCards[0].value = count;
    } catch (e) {
      console.error(e);
    } finally {
      this.isLoading.set(false);
    }
  }

  async onStatCardClick(title: string): Promise<void> {
    
    if (this.activeCard() === title) {
      this.activeCard.set('');
    } else {
      this.activeCard.set(title);
    }
    if (this.pageNumber) this.pageNumber.set(1);
    this.isCardLoading.set(true);
    try {
      await Promise.all([
        this.loadData(),
        new Promise(r => setTimeout(r, 400))
      ]);
    } finally {
      this.isCardLoading.set(false);
    }
  }
  // ADD this new private method, anywhere above onExportExcel:

  private getExportFilters(): CustomerFilters {
    const panelFilters = this.activeFilters();
    return {
      stringSearch: this.searchQuery() || undefined,
      status: panelFilters['status'] || undefined,
      emailStatus: panelFilters['emailStatus'] || undefined,
    };
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.customerService.exportExcel(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.customerService.exportPdf(this.getExportFilters()).subscribe({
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

  resetStatFilter(): void {
    this.activeCard.set('');
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  onSearch(q: string) {
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), q);
  }

  onApplyFilters(filters: Record<string, any>) {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  onResetFilters() {
    this.activeCard.set('');
    this.searchQuery.set('');
    this.activeFilters.set({});
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }
  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery());
  }
  onView(row: any) {
    this.dialog.open(CustomerDetailsDialog, {
      width: '700px',
      data: { customer: row },
    });
  }
  onEdit(row: any) {
    const dialogRef = this.dialog.open(UserDialog, {
      width: '600px',
      data: { user: row }
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.userService.updateUser(row.userId || row.id, result.user).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
              this.toast.success('Customer updated successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to update customer');
            }
          },
          error: (err) => this.toast.error(err.message || 'Error updating customer')
        });
      }
    });
  }
  onDelete(row: any) {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Customer',
        message: 'Are you sure you want to delete this customer? This action cannot be undone.',
        itemName: row.firstName ? `${row.firstName} ${row.lastName || ''}`.trim() : 'this customer'
      }
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.customerService.delete(row.id);
          this.toast.success('Customer deleted successfully');
          this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
        } catch (e) {
          this.toast.error('Failed to delete customer');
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
