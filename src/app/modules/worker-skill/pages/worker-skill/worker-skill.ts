import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { Component, signal, OnInit, inject , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';

import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { sortRows, toSortField } from '../../../../shared/utils/table-sort.util';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { WorkerSkillFilters, WorkerSkillService } from '../../../../services/worker-skill.service';
import { WorkerSkillDialog } from '../../dialogs/worker-skill-dialog/worker-skill-dialog';
import { ToastService } from '../../../../services/toast.service';
import { FilterConfig, FilterPanel } from '../../../../shared/components/filter-panel/filter-panel';
import { ServiceCategoryService } from '../../../../services/service-category.service';

@Component({
  selector: 'app-worker-skill',
  standalone: true,
  imports: [
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    PageHeader,
    SearchBar,
    DataTable,
    StatCard,
    FilterPanel,
  ],
  templateUrl: './worker-skill.html',
  styleUrl: './worker-skill.scss',
})
export class WorkerSkillComponent implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private service = inject(WorkerSkillService);
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== ''; });

  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  private categoryService = inject(ServiceCategoryService);

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);
  searchText = signal('');

  filterConfig = signal<FilterConfig[]>([
    { key: 'serviceCategoryId', label: 'Service Category', type: 'select', options: [] },
  ]);

  statCards = [
    { title: 'Total Skills', value: 0, icon: 'psychology', change: 0, color: 'customers' as const },
    {
      title: 'Categories Covered',
      value: 0,
      icon: 'category',
      change: 0,
      color: 'workers' as const,
    },
  ];

  columns: TableColumn[] = [
    { columnDef: 'name', header: 'Skill Name', cell: (r: any) => r.name },
    {
      columnDef: 'serviceCategoryName',
      header: 'Service Category',
      cell: (r: any) => r.serviceCategoryName,
    },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void {
    this.loadFilterOptions();
    this.loadData();
  }

  categoriesLoading = signal(false);
  categoriesError = signal(false);

  loadFilterOptions(): void {
    if (this.categoriesLoading()) return;
    this.categoriesLoading.set(true);
    this.categoriesError.set(false);
    this.categoryService
      .getAllCategoryOptions()
      .subscribe({
        next: (categories) => {
          this.filterConfig.update((config) =>
            config.map((item) =>
              item.key === 'serviceCategoryId'
                ? {
                    ...item,
                    options: [{ label: 'All categories', value: '' }, ...categories.map((category) => ({
                      label: `${category.name}${category.isActive === false ? ' (Inactive)' : ''}`,
                      value: category.id,
                    }))],
                  }
                : item,
            ),
          );
          this.categoriesLoading.set(false);
        },
        error: () => {
          this.categoriesLoading.set(false);
          this.categoriesError.set(true);
        },
      });
  }

  loadData(): void {
    this.isLoading.set(true);
    const filters = this.activeFilters();
    const effectiveSearch = this.searchText() || undefined;
    this.service
      .getWorkerSkills(
        this.pageSize(),
        this.pageNumber(),
        filters['serviceCategoryId'] || undefined,
        effectiveSearch,
        this.sortColumn() ? toSortField(this.columns, this.sortColumn()) : undefined,
        this.sortDirection() || undefined,
      )
      .subscribe({
        next: (res) => {
          if (res.succeeded && res.data) {
            this.data.set(sortRows(res.data.data, this.columns, this.sortColumn(), this.sortDirection()));
            this.totalCount.set(res.data.totalCount);

            this.statCards[0].value = res.data.totalCount;
            const uniqueCategories = new Set(res.data.data.map((s: any) => s.serviceCategoryId));
            this.statCards[1].value = uniqueCategories.size;
          }
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load worker skills:', err);
          this.isLoading.set(false);
        },
      });
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.loadData();
  }

  onSearch(query: string): void {
    this.searchText.set(query);
    this.pageNumber.set(1);
    this.loadData();
  }

  onApplyFilters(filters: Record<string, any>): void {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData();
  }

  onResetFilters(): void {
    this.activeFilters.set({});
    this.pageNumber.set(1);
    this.loadData();
  }

  private getExportFilters(): WorkerSkillFilters {
    const panelFilters = this.activeFilters();
    return {
      stringSearch: this.searchText() || undefined,
      serviceCategory: panelFilters['serviceCategoryId'] || undefined,
    };
  }

  onExportExcel(): void {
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
    } else {
      this.toast.error(err.message || 'Export failed.');
    }
  }

  onAddNew(): void {
    const dialogRef = this.dialog.open(WorkerSkillDialog, {
      width: '500px',
      data: {},
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.createWorkerSkill(result).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success(res.messages?.join(', ') || 'Worker skill created successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to create worker skill');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error creating worker skill',
            );
          },
        });
      }
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(WorkerSkillDialog, {
      width: '500px',
      data: { skill: row },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.service.updateWorkerSkill(row.id, result).subscribe({
          next: (res) => {
            if (res.succeeded) {
              this.loadData();
              this.toast.success('Worker skill updated successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to update worker skill');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error updating worker skill',
            );
          },
        });
      }
    });
  }

  onDelete(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Record',
        message: `Are you sure you want to delete ${row.name}?`,
        itemName: `${row.name}`
      }
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
      this.service.deleteWorkerSkill(row.id).subscribe({
        next: (res) => {
          if (res.succeeded) {
            this.loadData();
            this.toast.success(res.messages?.join(', ') || 'Worker skill deleted successfully.');
          } else {
            this.toast.error(res.messages?.join(', ') || 'Failed to delete worker skill');
          }
        },
        error: (err) => {
          this.toast.error(
            err.error?.messages?.join(', ') || err.message || 'Error deleting worker skill',
          );
        },
      });
    }
    });
  }

  onView(row: any): void {
    this.dialog.open(WorkerSkillDialog, {
      width: '500px',
      data: { skill: row, isViewMode: true }
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort.
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    this.pageNumber.set(1);
    this.loadData();
  }

}
