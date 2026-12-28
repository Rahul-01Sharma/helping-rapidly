import { matchesStatus } from '../../../../shared/utils/status-filter.util';
import { Component, signal, OnInit, inject , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { sortRows } from '../../../../shared/utils/table-sort.util';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { UserService } from '../../../../services/user.service';
import { EmployeeProfileService } from '../../../../services/employee-profile.service';
import { ServiceZoneService } from '../../../../services/service-zone.service';
import { UserDialog } from '../../dialogs/user-dialog';
import { PageEvent } from '@angular/material/paginator';
import { ToastService } from '../../../../services/toast.service';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

const EMPLOYMENT_STATUS_VALUES: Record<string, number> = { Active: 1, Inactive: 2, Terminated: 3, OnLeave: 4 };

// The API sends EmploymentStatus by name; numbers are mapped for older payloads.
function toEmploymentStatusName(value: unknown): string {
  if (typeof value === 'number') {
    return Object.keys(EMPLOYMENT_STATUS_VALUES).find(k => EMPLOYMENT_STATUS_VALUES[k] === value) ?? 'Unknown';
  }
  return value ? String(value) : 'Unknown';
}

@Component({
  selector: 'app-employee-management',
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
  templateUrl: './employee-management.html',
  styleUrl: './employee-management.scss',
})
export class EmployeeManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private userService = inject(UserService);
  private employeeProfileService = inject(EmployeeProfileService);
  private serviceZoneService = inject(ServiceZoneService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  activeCard = signal<string>('');
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  searchQuery = signal('');

  private getExportFilters() {
    const panelFilters = this.activeFilters();
    return {
      searchQuery: this.searchQuery(),
      department: panelFilters['department'],
      designation: panelFilters['designation'],
      // Mirrors JustHome.Domain.Enums.EmploymentStatus (Active = 1, Inactive = 2, Terminated = 3, OnLeave = 4).
      employmentStatus: EMPLOYMENT_STATUS_VALUES[panelFilters['status']],
    };
  }
  filterConfig: FilterConfig[] = [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Active', value: 'Active' },
        { label: 'Inactive', value: 'Inactive' },
        { label: 'On Leave', value: 'OnLeave' },
        { label: 'Terminated', value: 'Terminated' },
      ],
    },
    {
      key: 'department',
      label: 'Department',
      type: 'select', multiple: true,
      options: [
        { label: 'Admin', value: 'Admin' },
        { label: 'HR', value: 'HR' },
        { label: 'Operations', value: 'Operations' },
      ],
    },
    {
      key: 'location',
      label: 'Location',
      type: 'select', multiple: true,
      options: [
        { label: 'Headquarters', value: 'Headquarters' },
        { label: 'Branch 1', value: 'Branch 1' },
      ],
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
  serviceZones = signal<any[]>([]);
  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  statCards = [
    { title: 'Total Users', value: 0, icon: 'people', change: 0, color: 'customers' as const },
    { title: 'Active Users', value: 0, icon: 'person', change: 0, color: 'workers' as const },
    {
      title: 'Admins',
      value: 0,
      icon: 'admin_panel_settings',
      change: 0,
      color: 'revenue' as const,
    },
    { title: 'Suspended', value: 0, icon: 'block', change: -2.1, color: 'complaints' as const },
  ];

  columns: TableColumn[] = [
    { columnDef: 'id', header: 'ID', cell: (r: any) => r.id.substring(0, 8) },
    { columnDef: 'code', header: 'Code', cell: (r: any) => r.employeeCode },
    { columnDef: 'name', header: 'Name', cell: (r: any) => r.name },
    { columnDef: 'phone', header: 'Phone', cell: (r: any) => r.phone || '—' },
    { columnDef: 'email', header: 'Email', cell: (r: any) => r.email || '', isEmail: true },
    { columnDef: 'department', header: 'Department', cell: (r: any) => r.department },
    { columnDef: 'designation', header: 'Designation', cell: (r: any) => r.designation },
    { columnDef: 'primaryCluster', header: 'Primary Cluster', cell: (r: any) => r.clusterAssignments?.find((a: any) => a.isPrimary)?.clusterName || '—' },
    { columnDef: 'assignedClusters', header: 'Assigned Clusters', cell: (r: any) => r.clusterAssignments?.map((a: any) => a.clusterName || a.clusterId).join(', ') || 'No cluster access assigned' },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.status) },
    { columnDef: 'lastLogin', header: 'Last Login', cell: (r: any) => r.lastLogin || '—' },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void {
    this.loadServiceZones();
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.employeeProfileService.exportExcel(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.employeeProfileService.exportPdf(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingPdf.set(false);
        this.toast.success('PDF exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingPdf),
    });
  }

  private handleExportError(err: any, loadingSignal: ReturnType<typeof signal<boolean>>): void {
    loadingSignal.set(false);

    // Because responseType is 'blob', error bodies arrive as a Blob too — read them as text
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

  loadServiceZones(): void {
    this.serviceZoneService.getDropdown().subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.serviceZones.set(res.data);
        } else if (Array.isArray(res)) {
          this.serviceZones.set(res);
        }
        this.loadUsers();
      },
      error: (err) => {
        console.error('Failed to load service zones:', err);
        this.loadUsers();
      },
    });
  }

  getServiceZoneName(zoneId: string | null | undefined): string {
    if (!zoneId) return '—';
    const zone = this.serviceZones().find((z) => z.id === zoneId);
    return zone ? zone.name : '—';
  }

  loadUsers(): Promise<void> {
    return new Promise((resolve) => {
      this.isLoading.set(true);
      // Fetch a large page so that local filtering applies to the full dataset
      this.employeeProfileService.getProfiles(10000, 1, this.searchQuery()).subscribe({
        next: (res) => {
          if (res.succeeded && res.data) {
            const mapped = res.data.data.map((e: any) => ({
              id: e.id,
              userId: e.userId,
              name: `${e.firstName} ${e.lastName}`,
              firstName: e.firstName,
              lastName: e.lastName,
              email: e.email || '',
              phoneNumber: e.phoneNumber || '',
              department: e.department || 'N/A',
              location: e.location || '—',
              designation: e.designation || 'N/A',
              clusterAssignments: e.clusterAssignments || [],
              status: toEmploymentStatusName(e.employmentStatus ?? e.status),
              joiningDate: e.joiningDate || new Date().toISOString(),
            }));

            let filtered = mapped;
            const currentCard = this.activeCard();
            if (currentCard === 'Active Employees' || currentCard === 'Active Users') {
              filtered = mapped.filter((e: any) => e.status === 'Active');
            } else if (currentCard === 'Field Staff') {
              filtered = mapped.filter((e: any) => e.designation === 'Field Staff');
            } else if (currentCard === 'Suspended') {
              filtered = mapped.filter((e: any) => e.status === 'Inactive');
            }

            const panelFilters = this.activeFilters();
            if (panelFilters['status']) {
              filtered = filtered.filter((e: any) => e.status === panelFilters['status']);
            }
            filtered = filtered.filter((e: any) => matchesStatus(e.department, panelFilters['department']) && matchesStatus(e.location, panelFilters['location']));
            if (panelFilters['emailStatus']) {
              filtered = filtered.filter((e: any) => matchesStatus(e.email ? 'Has Email' : 'Pending', panelFilters['emailStatus']));
            }

            this.totalCount.set(filtered.length);

            // Apply the header sort before paging so the whole list is ordered, not just one page
            filtered = sortRows(filtered, this.columns, this.sortColumn(), this.sortDirection());

            // Local pagination
            const startIndex = (this.pageNumber() - 1) * this.pageSize();
            const paginated = filtered.slice(startIndex, startIndex + this.pageSize());
            this.data.set(paginated);

            // Update stats
            const activeCount = mapped.filter((m: any) => m.status === 'Active').length;
            const fieldCount = mapped.filter((m: any) => m.designation === 'Field Staff').length;
            this.statCards = [
              { ...this.statCards[0], value: mapped.length },
              { ...this.statCards[1], value: activeCount },
              { ...this.statCards[2], value: fieldCount },
              { ...this.statCards[3], value: mapped.length - activeCount },
            ];
          }
          this.isLoading.set(false);
          this.isCardLoading.set(false);
          resolve();
        },
        error: (err) => {
          console.error('Failed to load employees:', err);
          this.isLoading.set(false);
          this.isCardLoading.set(false);
          resolve();
        },
      });
    });
  }

  onSearch(q: string) {
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.loadUsers();
  }

  onApplyFilters(filters: Record<string, any>) {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadUsers();
  }

  onResetFilters() {
    this.activeCard.set('');
    this.searchQuery.set('');
    this.activeFilters.set({});
    this.pageNumber.set(1);
    this.loadUsers();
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
      await Promise.all([this.loadUsers(), new Promise((r) => setTimeout(r, 400))]);
    } finally {
      this.isCardLoading.set(false);
    }
  }

  resetStatFilter(): void {
    this.activeCard.set('');
    this.pageNumber.set(1);
    this.loadUsers();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.loadUsers();
  }

  onAddNew(): void {
    const dialogRef = this.dialog.open(UserDialog, {
      width: '920px',
      maxWidth: '95vw',
      data: {},
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.userService.createUser(result.user).subscribe({
          next: (res) => {
            if (res.succeeded) {
              const newUserId = res.data?.id || res.data?.Id || res.data;
              if (result.employeeProfile && newUserId) {
                result.employeeProfile.userId = newUserId;
                this.employeeProfileService.createProfile(result.employeeProfile).subscribe({
                  next: () => this.loadUsers(),
                  error: (err) => { console.error('Failed to create employee profile:', err); this.toast.error('User created, but profile failed: ' + (err.error?.messages?.join(', ') || err.message)); this.loadUsers(); },
                });
              } else {
                this.loadUsers();
              }
              this.toast.success(res.messages?.join(', ') || 'Employee created successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to create user');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || JSON.stringify(err.error?.errors) || err.message || 'Error creating user',
            );
          },
        });
      }
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(UserDialog, {
      width: '920px',
      maxWidth: '95vw',
      data: { user: row },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.userService.updateUser(row.userId || row.id, result.user).subscribe({
          next: (res) => {
            if (res.succeeded) {
              if (result.employeeProfile) {
                result.employeeProfile.userId = row.userId || row.id;
                const profileObservable = result.employeeProfile.id
                  ? this.employeeProfileService.updateProfile(
                      result.employeeProfile.id,
                      result.employeeProfile,
                    )
                  : this.employeeProfileService.createProfile(result.employeeProfile);

                profileObservable.subscribe({
                  next: () => this.loadUsers(),
                  error: (err) => { console.error('Failed to save employee profile:', err); this.toast.error('Profile save failed: ' + (err.error?.messages?.join(', ') || err.message)); this.loadUsers(); },
                });
              } else {
                this.loadUsers();
              }
              this.toast.success('Employee updated successfully.');
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to update user');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error updating user',
            );
          },
        });
      }
    });
  }

  onView(row: any): void {
    const dialogRef = this.dialog.open(UserDialog, {
      width: '920px',
      maxWidth: '95vw',
      data: { user: row, isViewMode: true },
    });
  }

  onDelete(row: any): void {
    if (confirm(`Are you sure you want to deactivate user ${row.name}?`)) {
      this.userService.deleteUser(row.id).subscribe({
        next: (res) => {
          if (res.succeeded) {
            this.loadUsers();
            this.toast.success(res.messages?.join(', ') || 'Employee deleted successfully.');
          } else {
            this.toast.error(res.messages?.join(', ') || 'Failed to delete user');
          }
        },
        error: (err) => {
          this.toast.error(err.error?.messages?.join(', ') || err.message || 'Error deleting user');
        },
      });
    }
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    this.pageNumber.set(1);
    this.loadUsers();
  }

}



