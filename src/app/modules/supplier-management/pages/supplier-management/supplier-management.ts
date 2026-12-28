import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { ViewDialog } from '../../../../shared/dialogs/view-dialog/view-dialog';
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
import { sortRows } from '../../../../shared/utils/table-sort.util';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { SupplierFilters, SupplierService } from '../../../../services/api-services';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { SupplierDialog } from '../../dialogs/supplier-dialog';
import { ToastService } from '../../../../services/toast.service';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-supplier-management',
  standalone: true,
  imports: [
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    FormsModule,
    PageHeader,
    SearchBar,
    DataTable,
    StatCard,
    FilterPanel,
  ],
  templateUrl: './supplier-management.html',
  styleUrl: './supplier-management.scss',
})
export class SupplierManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private supplierService = inject(SupplierService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  searchQuery = signal('');
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== ''; });

  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  // Layout features
  selectedCard = signal<string>('');
  cardClickLoading = signal(false);

  filterConfig: FilterConfig[] = [
    { key: 'isActive', label: 'Status', type: 'select', options: [
      { label: 'All Statuses', value: '' }, { label: 'Active', value: true }, { label: 'Inactive', value: false }
    ] },
    ...['isVerified', 'gstVerified'].map(key => ({
      key, label: key === 'isVerified' ? 'Supplier Verification' : 'GST Verification',
      type: 'select' as const, options: [
        { label: 'All', value: '' }, { label: 'Verified', value: true }, { label: 'Not Verified', value: false }
      ]
    }))
  ];
  rawSuppliers = signal<any[]>([]);
  private loadVersion = 0;
  statCards = [
    { title: 'Total Suppliers', value: 0, icon: 'local_shipping', change: 0, color: 'customers' as const },
    { title: 'Active', value: 0, icon: 'check_circle', change: 0, color: 'workers' as const },
    { title: 'Verified', value: 0, icon: 'verified', change: 0, color: 'bookings' as const },
    { title: 'GST Verified', value: 0, icon: 'task_alt', change: 0, color: 'revenue' as const }
  ];

  columns: TableColumn[] = [
    { columnDef: 'companyName', header: 'Company', cell: r => r.companyName || '—' },
    { columnDef: 'contactPersonName', header: 'Contact Person', cell: r => r.contactPersonName || '—' },
    { columnDef: 'phone', header: 'Phone', cell: r => r.phone || '—' },
    { columnDef: 'email', header: 'Email', cell: r => r.email || '—' },
    { columnDef: 'fullAddress', header: 'Address', cell: r => r.fullAddress || '—' },
    { columnDef: 'rating', header: 'Rating', cell: r => r.rating ?? '—' },
    { columnDef: 'isVerified', header: 'Verified', cell: r => r.isVerified ? 'Yes' : 'No' },
    { columnDef: 'gstVerified', header: 'GST Verified', cell: r => r.gstVerified ? 'Yes' : 'No' },
    { columnDef: 'isActive', header: 'Status', isBadge: true, cell: r => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive') }
  ];

  data = signal<any[]>([]);

  ngOnInit(): void {
    this.loadData();
  }

  async loadData(_page = this.pageNumber(), _size = this.pageSize(), _search = this.searchQuery()): Promise<void> {
    const version = ++this.loadVersion;
    this.isLoading.set(true);
    try {
      const suppliers = await this.supplierService.getAllForFiltering();
      if (version !== this.loadVersion) return;
      this.rawSuppliers.set(suppliers);
      this.applyLocalFilters();
    } catch {
      if (version !== this.loadVersion) return;
      this.rawSuppliers.set([]);
      this.applyLocalFilters();
      this.toast.error('Unable to load the complete supplier list. Please retry.');
    } finally {
      if (version === this.loadVersion) this.isLoading.set(false);
    }
  }

  applyLocalFilters(): void {
    const all = this.rawSuppliers();
    this.statCards[0].value = all.length;
    this.statCards[1].value = all.filter(s => s.isActive === true).length;
    this.statCards[2].value = all.filter(s => s.isVerified === true).length;
    this.statCards[3].value = all.filter(s => s.gstVerified === true).length;
    const filters = this.buildFilters();
    let items = all.filter(s => ['isActive', 'isVerified', 'gstVerified'].every(key => {
      const value = filters[key as keyof SupplierFilters];
      return value === undefined || s[key] === value;
    }));
    const search = (filters.stringSearch || '').toLowerCase();
    // Match the fields supported by both supplier export specifications.
    if (search) items = items.filter(s =>
      ['companyName', 'firstName', 'phone', 'email', 'gstNumber', 'panNumber', 'businessRegistrationNumber']
        .some(key => String(s[key] ?? '').toLowerCase().includes(search)));
    this.totalCount.set(items.length);
    const lastPage = Math.max(1, Math.ceil(items.length / this.pageSize()));
    this.pageNumber.set(Math.min(this.pageNumber(), lastPage));
    const offset = (this.pageNumber() - 1) * this.pageSize();
    items = sortRows(items, this.columns, this.sortColumn(), this.sortDirection());
    this.data.set(items.slice(offset, offset + this.pageSize()));
  }

  private buildFilters(): SupplierFilters {
    const filters: SupplierFilters = { stringSearch: this.searchQuery().trim() };
    for (const key of ['isActive', 'isVerified', 'gstVerified'] as const) {
      const value = this.activeFilters()[key];
      if (typeof value === 'boolean') filters[key] = value;
    }
    return filters;
  }

  onExportExcel(): void {
    if (this.isExportingExcel()) return;
    this.isExportingExcel.set(true);
    this.supplierService.exportExcel(this.buildFilters()).subscribe({
      next: () => this.isExportingExcel.set(false),
      error: (err) => {
        console.error('Excel export failed:', err);
        this.isExportingExcel.set(false);
          this.toast.success('Excel exported successfully.');
        },
    });
  }

  onExportPdf(): void {
    if (this.isExportingPdf()) return;
    this.isExportingPdf.set(true);
    this.supplierService.exportPdf(this.buildFilters()).subscribe({
      next: () => this.isExportingPdf.set(false),
      error: (err) => {
        console.error('PDF export failed:', err);
        this.isExportingPdf.set(false);
          this.toast.success('PDF exported successfully.');
        },
    });
  }

  onStatCardClick(title: string): void {
    const key = ({ Active: 'isActive', Verified: 'isVerified', 'GST Verified': 'gstVerified' } as Record<string, string>)[title];
    this.onFilterApply(key ? { ...this.activeFilters(), [key]: true } : {});
    this.selectedCard.set(title);
  }

  resetSelection(): void { this.onFilterReset(); }

  onFilterApply(filters: Record<string, any>): void {
    this.activeFilters.set(Object.fromEntries(
      Object.entries(filters).filter(([key, value]) =>
        ['isActive', 'isVerified', 'gstVerified'].includes(key) && typeof value === 'boolean')));
    this.selectedCard.set('');
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  onFilterReset(): void { this.onFilterApply({}); }

  onSearch(q: string): void {
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.applyLocalFilters();
  }

  onView(supplier: any): void {
    const text = (value: unknown): string => String(value ?? '').trim() || 'Not provided';
    const verification = (value: unknown): string => value === true ? 'Verified' : value === false ? 'Not verified' : 'Not provided';
    this.dialog.open(ViewDialog, {
      width: '760px',
      maxWidth: '95vw',
      data: {
        title: 'Supplier Details',
        icon: 'local_shipping',
        fields: [
          { key: 'companyName', label: 'Company Name' },
          { key: 'contactPersonName', label: 'Contact Person' },
          { key: 'phone', label: 'Phone' },
          { key: 'email', label: 'Email' },
          { key: 'status', label: 'Status' },
          { key: 'rating', label: 'Rating' },
          { key: 'isVerified', label: 'Supplier Verification' },
          { key: 'verifiedOn', label: 'Verified On', type: 'date' },
          { key: 'gstNumber', label: 'GST Number' },
          { key: 'gstVerified', label: 'GST Verification' },
          { key: 'businessRegistrationNumber', label: 'Business Registration Number' },
          { key: 'panNumber', label: 'PAN Number' },
          { key: 'fullAddress', label: 'Address' },
          { key: 'houseNo', label: 'House Number' },
          { key: 'floor', label: 'Floor' },
          { key: 'landmark', label: 'Landmark' },
          { key: 'website', label: 'Website' },
          { key: 'description', label: 'Description' },
          { key: 'createdOn', label: 'Created On', type: 'date' },
          { key: 'lastModifiedOn', label: 'Last Updated', type: 'date' }
        ],
        values: {
          ...Object.fromEntries(['companyName', 'phone', 'email', 'gstNumber', 'businessRegistrationNumber',
            'panNumber', 'fullAddress', 'houseNo', 'floor', 'landmark', 'website', 'description']
            .map(key => [key, text(supplier[key])])),
          contactPersonName: text(supplier.contactPersonName?.trim() ||
            [supplier.firstName, supplier.lastName].filter(Boolean).join(' ')).replace(/\s+/g, ' '),
          status: supplier.isActive === true ? 'Active' : supplier.isActive === false ? 'Inactive' : 'Not provided',
          rating: supplier.rating ?? 'Not provided',
          isVerified: verification(supplier.isVerified),
          gstVerified: verification(supplier.gstVerified),
          ...Object.fromEntries(['verifiedOn', 'createdOn', 'lastModifiedOn'].map(key =>
            [key, supplier[key] && !Number.isNaN(Date.parse(supplier[key])) ? supplier[key] : null]))
        }
      }
    });
  }

  onAddNew(): void {
    const dialogRef = this.dialog.open(SupplierDialog, {
      width: '600px',
      data: {},
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading.set(true);
        this.supplierService
          .create(result)
          .then((res) => {
            this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
            this.toast.success('Supplier created successfully');
          })
          .catch((err) => {
            console.error(err);
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Failed to create supplier',
            );
            this.isLoading.set(false);
          });
      }
    });
  }

  onEdit(row: any) {
    const dialogRef = this.dialog.open(SupplierDialog, {
      width: '600px',
      data: { supplier: row },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading.set(true);
        this.supplierService
          .update(row.id, result)
          .then((res) => {
            this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
            this.toast.success('Supplier updated successfully');
          })
          .catch((err) => {
            console.error(err);
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Failed to update supplier',
            );
            this.isLoading.set(false);
          });
      }
    });
  }

  onDelete(row: any) {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Supplier',
        message: `Are you sure you want to delete supplier ${row.companyName || row.name}?`,
        itemName: `${row.companyName || row.name}`,
      },
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
        this.isLoading.set(true);
        this.supplierService
          .delete(row.id)
          .then((res) => {
            this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
            this.toast.success('Supplier deleted successfully');
          })
          .catch((err) => {
            console.error(err);
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Failed to delete supplier',
            );
            this.isLoading.set(false);
          });
      }
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort.
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

}
