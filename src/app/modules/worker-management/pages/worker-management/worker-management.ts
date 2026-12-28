import { statusValues, mapStatus, matchesStatus } from '../../../../shared/utils/status-filter.util';
import { ConfirmDialog } from '../../../../shared/dialogs/confirm-dialog/confirm-dialog';
import { UserService } from '../../../../services/user.service';
import { EmployeeProfileService } from '../../../../services/employee-profile.service';
import { UserDialog } from '../../../employee-management/dialogs/user-dialog';
import { Component, signal, inject, OnInit , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { WorkerApiService, workerFilters } from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { WorkerVerificationDialog } from '../../dialogs/worker-verification-dialog';
import { ToastService } from '../../../../services/toast.service';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';
import { ServiceZoneService } from '../../../../services/service-zone.service';

@Component({
  selector: 'app-worker-management',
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
  templateUrl: './worker-management.html',
  styleUrl: './worker-management.scss',
})
export class WorkerManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private workerService = inject(WorkerApiService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  private serviceZoneService = inject(ServiceZoneService);
  private userService = inject(UserService);
  private employeeProfileService = inject(EmployeeProfileService);
  activeCard = signal<string>('');
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  searchQuery = signal('');
  isExportingExcel = signal(false);
  isExportingPdf = signal(false);
  serviceZones = signal<any[]>([]);

  filterConfig: FilterConfig[] = [
    {
      key: 'status',
      label: 'Status',
      type: 'select', multiple: true,
      options: [
        { label: 'Pending', value: 'Pending' },
        { label: 'Under Review', value: 'Under Review' },
        { label: 'Active', value: 'Active' },
        { label: 'Suspended', value: 'Suspended' },
        { label: 'Approved', value: 'Approved' },
      ],
    },
    {
      key: 'location',
      label: 'Location',
      type: 'select',
      options: [],
    },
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
      title: 'Total Workers',
      value: 0,
      icon: 'engineering',
      change: 0,
      color: 'workers' as const,
    },
    { title: 'Available', value: 0, icon: 'check_circle', change: 0, color: 'bookings' as const },
    { title: 'On Job', value: 0, icon: 'build', change: -2.1, color: 'revenue' as const },
    { title: 'On Leave', value: 0, icon: 'event_busy', change: 0, color: 'complaints' as const },
  ];
  columns: TableColumn[] = [
    {
      columnDef: 'profileImageUrl',
      header: 'Image',
      cell: (r: any) => r.profileImageUrl || '',
      isImage: true,
    },
    { columnDef: 'id', header: 'ID', cell: (r: any) => r.id?.substring(0, 8) || '' },
    { columnDef: 'workerCode', header: 'Code', cell: (r: any) => r.workerCode || '—' },
    {
      columnDef: 'name',
      header: 'Name',
      cell: (r: any) => (r.firstName || '') + ' ' + (r.lastName || ''),
    },
    { columnDef: 'email', header: 'Email', cell: (r: any) => r.email || '', isEmail: true },
    { columnDef: 'phoneNumber', header: 'Phone', cell: (r: any) => r.phoneNumber || '—' },
    { columnDef: 'skill', header: 'Skill', cell: (r: any) => r.primaryServiceCategoryName || '—' },
    { columnDef: 'location', header: 'Location', cell: (r: any) => r.fullAddress || '—' },
    {
      columnDef: 'rating',
      header: 'Rating',
      cell: (r: any) => (r.rating !== undefined ? r.rating : '—'),
    },
    {
      columnDef: 'jobs',
      header: 'Jobs Done',
      cell: (r: any) => (r.totalJobsCompleted !== undefined ? r.totalJobsCompleted : 0),
    },
    {
      columnDef: 'status',
      header: 'Status',
      isBadge: true,
      cell: (r: any) => {
        let statusStr = 'Unknown';
        if (typeof r.onboardingStatus === 'number') {
          statusStr =
            [
              'Draft',
              'Under Verification',
              'Active',
              'Suspended',
              'Approved',
              'OTP Verified',
              'Documents Pending',
              'Training Pending',
              'Declaration Pending',
              'Rejected',
            ][r.onboardingStatus] ?? 'Unknown';
        } else if (typeof r.onboardingStatus === 'string') {
          // e.g. "Approved" -> "Approved", "TrainingPending" -> "Training Pending"
          statusStr = r.onboardingStatus.replace(/([A-Z])/g, ' $1').trim();
        }
        return StatusColorUtil.getBadge(statusStr);
      },
    },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void {
    this.loadServiceZones();
  }

  private loadServiceZones(): void {
    this.serviceZoneService.getDropdown().subscribe({
      next: (res) => {
        const zones =
          res?.succeeded && Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : [];
        this.serviceZones.set(zones);
        this.filterConfig = this.filterConfig.map((filter) =>
          filter.key === 'location'
            ? {
                ...filter,
                options: zones.map((zone: any) => ({ label: zone.name, value: zone.id })),
              }
            : filter,
        );
        this.loadData();
      },
      error: () => this.loadData(),
    });
  }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    // Fetch a large page so that local filtering applies to the full dataset
    const panelFilters = this.activeFilters();
    const statusMap: Record<string, number> = {
      Pending: 0,
      'Under Review': 1,
      Active: 2,
      Suspended: 3,
      Approved: 4,
    };
    const query = QueryBuilder.create()
      .withPage(1, 10000)
        .withSort(this.sortColumn(), this.sortDirection() as any)
      .withSearch(search)
      .withFilter(
        'onboardingStatus',
        mapStatus(panelFilters['status'], value => statusMap[value]),
      )
      .withFilter('emailStatus', panelFilters['emailStatus'])
      .withFilter('serviceZoneId', panelFilters['location'])
      .build();
    await this.workerService.loadAll(query);

    let items = this.workerService.items() as any[];
    const currentCard = this.activeCard();
    if (currentCard) {
      if (currentCard === 'Available') {
        items = items.filter(
          (i: any) =>
            i.onboardingStatus === 2 ||
            i.onboardingStatus === 4 ||
            i.onboardingStatus === 'Active' ||
            i.onboardingStatus === 'Approved',
        );
      } else if (currentCard === 'On Job') {
        items = items.filter(
          (i: any) => i.onboardingStatus === 1 || i.onboardingStatus === 'UnderVerification',
        );
      } else if (currentCard === 'On Leave') {
        items = items.filter(
          (i: any) => i.onboardingStatus === 3 || i.onboardingStatus === 'Suspended',
        );
      }
    }

    if (panelFilters['status']) {
      const statusMap: Record<string, (string | number)[]> = {
        Pending: [0, 'Draft', 'Pending'],
        'Under Review': [1, 'UnderVerification', 'UnderReview'],
        Active: [2, 'Active'],
        Suspended: [3, 'Suspended'],
        Approved: [4, 'Approved'],
      };
      const wantStatuses = statusValues(panelFilters['status']).flatMap(value => statusMap[value] || []);
      items = items.filter((i: any) => wantStatuses.includes(i.onboardingStatus));
    }
    if (panelFilters['emailStatus']) {
      items = items.filter((i: any) => matchesStatus(i.email ? 'Has Email' : 'Pending', panelFilters['emailStatus']));
    }

    this.totalCount.set(items.length);

    const startIndex = (pageNumber - 1) * pageSize;
    const paginated = items.slice(startIndex, startIndex + pageSize);
    this.data.set(paginated);

    const allItems = this.workerService.items() as any[];
    this.statCards = [
      { ...this.statCards[0], value: allItems.length },
      {
        ...this.statCards[1],
        value: allItems.filter((w) => w.onboardingStatus === 2 || w.onboardingStatus === 4).length,
      },
      { ...this.statCards[2], value: allItems.filter((w) => w.onboardingStatus === 1).length },
      { ...this.statCards[3], value: allItems.filter((w) => w.onboardingStatus === 3).length },
    ];
    this.isLoading.set(false);
  }

  async onStatCardClick(title: string): Promise<void> {
    if (this.activeCard() === title || title.startsWith('Total')) {
      this.activeCard.set('');
    } else {
      this.activeCard.set(title);
    }
    this.pageNumber.set(1);
    this.isCardLoading.set(true);

    try {
      await Promise.all([
        this.loadData(1, this.pageSize(), this.searchQuery()),
        new Promise((r) => setTimeout(r, 400)),
      ]);
    } finally {
      this.isCardLoading.set(false);
    }
  }

  private getExportFilters(): workerFilters {
    const panelFilters = this.activeFilters();
    const statusMap: Record<string, number> = {
      Pending: 0,
      'Under Review': 1,
      Active: 2,
      Suspended: 3,
      Approved: 4,
    };
    return {
      stringSearch: this.searchQuery() || undefined,
      onboardingStatus: mapStatus(panelFilters['status'], value => statusMap[value]),
      emailStatus: panelFilters['emailStatus'] || undefined,
      serviceZoneId: panelFilters['location'] || undefined,
    };
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.workerService.exportExcel(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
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

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.workerService.exportPdf(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingPdf.set(false);
        this.toast.success('PDF exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingPdf),
    });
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
    const dialogRef = this.dialog.open(WorkerVerificationDialog, {
      width: '1000px',
      maxWidth: '95vw',
      data: { worker: row },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
      }
    });
  }

  onEdit(row: any) {
    const dialogRef = this.dialog.open(UserDialog, {
      width: '920px', maxWidth: '95vw', data: { user: row, isWorkerMode: true }
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.userService.updateUser(row.userId || row.id, result.user).subscribe({
          next: (res) => {
            if (res.succeeded) {
              if (result.workerProfile) {
                result.workerProfile.userId = row.userId || row.id;
                const profileObservable = result.workerProfile.id
                  ? this.workerService.update(row.userId || row.id, result.workerProfile)
                  : this.workerService.create(result.workerProfile);
                profileObservable.then(() => this.loadData()).catch((err: any) => console.error(err));
              } else {
                this.loadData();
              }
              this.toast.success('Worker updated successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to update worker');
            }
          },
          error: (err) => this.toast.error(err.message || 'Error updating worker')
        });
      }
    });
  }

  onDelete(row: any) {
    const dialogRef = this.dialog.open(ConfirmDialog, {
      width: '420px',
      data: {
        title: 'Delete Worker?',
        message: `Are you sure you want to delete:<br><br><b>${row.firstName} ${row.lastName}</b><br>Worker Code: ${row.workerCode}<br><br>This action cannot be easily undone.`,
        confirmText: 'Delete Worker',
        cancelText: 'Cancel',
        confirmColor: 'warn',
        icon: 'warning',
      },
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (!confirmed) return;
      this.toast.info('Deleting worker...');
      try {
        await this.workerService.delete(row.id);
        this.toast.success('Worker deleted successfully');
        this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
      } catch (e: any) {
        this.toast.error(e?.message || 'Failed to delete worker');
      }
    });
  }

  onAddWorker() {
    const dialogRef = this.dialog.open(UserDialog, {
      width: '920px', maxWidth: '95vw', data: { isWorkerMode: true }
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.userService.createUser(result.user).subscribe({
          next: (res) => {
            if (res.succeeded) {
              const newUserId = res.data?.id || res.data?.Id || res.data;
              if (result.workerProfile && newUserId) {
                result.workerProfile.userId = newUserId;
                this.workerService.create(result.workerProfile).then(() => this.loadData()).catch((err: any) => console.error(err));
              } else {
                this.loadData();
              }
              this.toast.success('Worker created successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to create worker');
            }
          },
          error: (err) => this.toast.error(err.message || 'Error creating worker')
        });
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




