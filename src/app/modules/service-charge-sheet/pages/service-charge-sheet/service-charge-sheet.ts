import { Component, OnInit, inject, signal , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { forkJoin } from 'rxjs';
import { ServiceChargeSheet, ServiceChargeSheetFilters } from '../../../../models/service-charge-sheet.model';
import { ServiceChargeSheetService } from '../../../../services/service-charge-sheet.service';
import { SubCategoryService } from '../../../../services/sub-category.service';
import { ToastService } from '../../../../services/toast.service';
import { FilterConfig, FilterPanel } from '../../../../shared/components/filter-panel/filter-panel';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { ServiceChargeSheetDialog } from '../../dialogs/service-charge-sheet-dialog/service-charge-sheet-dialog';
import { ServiceChargeSheetDetailsDialog } from '../../dialogs/service-charge-sheet-details-dialog/service-charge-sheet-details-dialog';

@Component({
  selector: 'app-service-charge-sheet',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatDialogModule, MatIconModule, MatPaginatorModule,
    MatTooltipModule, PageHeader, SearchBar, StatCard, FilterPanel],
  templateUrl: './service-charge-sheet.html',
  styleUrl: './service-charge-sheet.scss',
})
export class ServiceChargeSheetComponent implements OnInit {
  private readonly service = inject(ServiceChargeSheetService);
  private readonly subCategoryService = inject(SubCategoryService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  readonly data = signal<ServiceChargeSheet[]>([]);
  readonly expandedIds = signal<Set<string>>(new Set());
  readonly loading = signal(false);
  readonly search = signal('');
  readonly activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.activeCard() || '') !== ''; });

  readonly pageNumber = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly activeCard = signal('');

  stats = [
    { title: 'Total Charge Sheets', value: 0, icon: 'receipt_long', change: 0, color: 'customers' as const },
    { title: 'Active', value: 0, icon: 'check_circle', change: 0, color: 'workers' as const },
    { title: 'Inactive', value: 0, icon: 'cancel', change: 0, color: 'complaints' as const },
  ];

  filterConfig: FilterConfig[] = [
    { key: 'subCategoryId', label: 'Subcategory', type: 'select', options: [] },
    { key: 'isActive', label: 'Status', type: 'select', options: [{ label: 'Active', value: true }, { label: 'Inactive', value: false }] },
    { key: 'minServiceCharge', label: 'Minimum service charge', type: 'number' },
    { key: 'maxServiceCharge', label: 'Maximum service charge', type: 'number' },
    { key: 'fromDate', label: 'From date', type: 'date' },
    { key: 'toDate', label: 'To date', type: 'date' },
  ];

  ngOnInit(): void {
    this.loadSubcategories();
    this.loadData();
    this.loadStats();
  }

  loadData(): void {
    this.loading.set(true);
    this.service.getAll(this.buildFilters()).subscribe({
      next: response => {
        if (response.succeeded && response.data) {
          this.data.set(response.data.data ?? []);
          this.expandedIds.set(new Set());
          this.totalCount.set(response.data.totalCount ?? 0);
        } else this.toast.error(response.messages?.join(', ') || 'Unable to load service charge sheets.');
        this.loading.set(false);
      },
      error: error => {
        this.loading.set(false);
        this.toast.error(error.error?.messages?.join(', ') || 'Unable to load service charge sheets.');
      },
    });
  }

  onSearch(value: string): void { this.search.set(value); this.pageNumber.set(1); this.loadData(); }
  onApplyFilters(value: Record<string, any>): void { this.activeFilters.set(value); this.activeCard.set(''); this.pageNumber.set(1); this.loadData(); }
  onResetFilters(): void { this.activeFilters.set({}); this.activeCard.set(''); this.pageNumber.set(1); this.loadData(); }
  onPageChange(event: PageEvent): void { this.pageSize.set(Math.min(event.pageSize, 100)); this.pageNumber.set(event.pageIndex + 1); this.loadData(); }

  onStatClick(title: string): void {
    this.activeFilters.set({});
    this.activeCard.set(title.startsWith('Total') || this.activeCard() === title ? '' : title);
    this.pageNumber.set(1);
    this.loadData();
  }

  openCreate(): void { this.openDialog({}); }
  openView(row: ServiceChargeSheet): void {
    this.dialog.open(ServiceChargeSheetDetailsDialog, {
      width: '960px', maxWidth: '96vw', maxHeight: '92vh', data: { sheet: row },
    });
  }
  openEdit(row: ServiceChargeSheet): void { this.openDialog({ id: row.id }); }

  toggleExpanded(id: string): void {
    this.expandedIds.update(current => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  isExpanded(id: string): boolean { return this.expandedIds().has(id); }

  private openDialog(data: { id?: string }): void {
    this.dialog.open(ServiceChargeSheetDialog, { width: '1100px', maxWidth: '96vw', maxHeight: '92vh', data })
      .afterClosed().subscribe(changed => {
        if (changed) { this.loadData(); this.loadStats(); }
      });
  }

  private loadSubcategories(): void {
    this.subCategoryService.getSubCategories(100, 1).subscribe({
      next: response => {
        const filter = this.filterConfig.find(item => item.key === 'subCategoryId');
        if (filter) filter.options = (response.data?.data ?? []).map(item => ({ label: item.name, value: item.id }));
        this.filterConfig = [...this.filterConfig];
      },
    });
  }

  private loadStats(): void {
    const base = { ...this.buildFilters(), search: '', subCategoryId: null, minServiceCharge: null, maxServiceCharge: null, fromDate: null, toDate: null, pageNumber: 1, pageSize: 1 };
    forkJoin([
      this.service.getAll({ ...base, isActive: null }),
      this.service.getAll({ ...base, isActive: true }),
      this.service.getAll({ ...base, isActive: false }),
    ]).subscribe({ next: responses => this.stats = this.stats.map((item, index) => ({ ...item, value: responses[index].data?.totalCount ?? 0 })) });
  }

  private buildFilters(): ServiceChargeSheetFilters {
    const filters = this.activeFilters();
    const cardStatus = this.activeCard() === 'Active' ? true : this.activeCard() === 'Inactive' ? false : null;
    return {
      search: this.search(),
      subCategoryId: filters['subCategoryId'] || null,
      isActive: filters['isActive'] ?? cardStatus,
      minServiceCharge: this.numberOrNull(filters['minServiceCharge']),
      maxServiceCharge: this.numberOrNull(filters['maxServiceCharge']),
      fromDate: this.dateOrNull(filters['fromDate']),
      toDate: this.dateOrNull(filters['toDate']),
      pageNumber: this.pageNumber(),
      pageSize: Math.min(this.pageSize(), 100),
    };
  }

  private numberOrNull(value: unknown): number | null { return value === '' || value == null ? null : Number(value); }
  private dateOrNull(value: unknown): string | null {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(String(value));
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  total(row: ServiceChargeSheet, key: 'serviceCharge' | 'labourCharge'): number { return (row.serviceChargeSheets ?? []).reduce((sum, item) => sum + Number(item[key] || 0), 0); }
  currency(value: number): string { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value); }
}
