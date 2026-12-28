import { Component, signal, OnInit, inject , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { UserService } from '../../../../services/user.service';
import { EmployeeProfileService } from '../../../../services/employee-profile.service';
import { ServiceZoneService } from '../../../../services/service-zone.service';
import { UserDialog } from '../../../employee-management/dialogs/user-dialog';
import { DeleteDialog, DeleteDialogResult } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { SuspendedUsersDialog } from '../../dialogs/suspended-users-dialog/suspended-users-dialog';
import { PageEvent } from '@angular/material/paginator';
import { ToastService } from '../../../../services/toast.service';
import { workerFilters } from '../../../../services/api-services';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-user-management',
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
  templateUrl: './user-management.html',
  styleUrl: './user-management.scss',
})
export class UserManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private userService = inject(UserService);
  private employeeProfileService = inject(EmployeeProfileService);
  private serviceZoneService = inject(ServiceZoneService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);

  activeFilter = signal<string>('');
  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);
  isCardLoading = signal(false);
  activeCard = signal<string>('');
  serviceZones = signal<any[]>([]);
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });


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
    {
      key: 'role',
      label: 'Role',
      type: 'select', multiple: true,
      options: [
        { label: 'Customer', value: 'Customer' },
        { label: 'Employee', value: 'Employee' },
        { label: 'Worker', value: 'Worker' },
      ],
    },
    { key: 'location', label: 'Location', type: 'select', options: [] },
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

  statCards = signal([
    { title: 'Customers', value: 0, icon: 'people', change: 0, color: 'customers' as const },
    { title: 'Workers', value: 0, icon: 'engineering', change: 0, color: 'workers' as const },
    {
      title: 'Management',
      value: 0,
      icon: 'admin_panel_settings',
      change: 0,
      color: 'revenue' as const,
    },
    { title: 'Suspended', value: 0, icon: 'block', change: -2.1, color: 'complaints' as const },
  ]);

  columns: TableColumn[] = [
    { columnDef: 'id', header: 'ID', cell: (r: any) => r.id.substring(0, 8) },
    { columnDef: 'name', header: 'Name', cell: (r: any) => r.name },
    { columnDef: 'phone', header: 'Phone', cell: (r: any) => r.phoneNumber || '—' },
    { columnDef: 'email', header: 'Email', cell: (r: any) => r.email, isEmail: true },
    { columnDef: 'role', header: 'Role', cell: (r: any) => r.role },
    { columnDef: 'location', header: 'Location', cell: (r: any) => r.location },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.status) },
    { columnDef: 'lastLogin', header: 'Last Login', cell: (r: any) => r.lastLogin },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void {
    this.loadUserStats();
    this.loadServiceZones();
  }

  private loadUserStats(): void {
    this.userService.getUserStats().subscribe({
      next: (stats) => {
        this.statCards.update((cards) => [
          { ...cards[0], value: stats.customers },
          { ...cards[1], value: stats.workers },
          { ...cards[2], value: stats.management },
          { ...cards[3], value: stats.suspendedUsers },
        ]);
      },
      error: (err) => {
        console.error('Failed to load user statistics:', err);
        this.toast.error('User statistics could not be loaded.');
      },
    });
  }

  private getExportFilters(): workerFilters {
    const panelFilters = this.activeFilters();
    return {
      stringSearch: this.searchQuery() || undefined,
      status: panelFilters['status'] || undefined,
      emailStatus: panelFilters['emailStatus'] || undefined,
    };
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.userService.exportExcel(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.userService.exportPdf(this.getExportFilters()).subscribe({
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

  loadServiceZones(): void {
    this.serviceZoneService.getDropdown().subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.serviceZones.set(res.data);
        } else if (Array.isArray(res)) {
          this.serviceZones.set(res);
        }

        // Update the location dropdown once zones are available.
        const locOptions = this.serviceZones().map((z) => ({ label: z.name, value: z.name }));
        const config = [...this.filterConfig];
        const locFilter = config.find((c) => c.key === 'location');
        if (locFilter) locFilter.options = locOptions;
        this.filterConfig = config;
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

      const query: any = {
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
        stringSearch: this.searchQuery()
      };
      if (this.sortColumn()) {
        query.sortColumn = this.sortColumn();
        query.sortOrder = this.sortDirection();
      }

      const currentCard = this.activeCard();
      if (currentCard === 'Customers') {
        query.role = 'Customer';
      } else if (currentCard === 'Workers') {
        query.role = 'Worker';
      } else if (currentCard === 'Management') {
        query.role = 'Management';
      } else if (currentCard === 'Suspended') {
        query.isActive = false;
      }

      const panelFilters = this.activeFilters();
      if (panelFilters['status']) {
        query.isActive = panelFilters['status'] === 'Active';
      }
      if (panelFilters['role']) {
        query.role = panelFilters['role'];
      }
      if (panelFilters['location']) {
        query.location = panelFilters['location'];
      }
      if (panelFilters['emailStatus']) {
        query.emailStatus = panelFilters['emailStatus'];
      }

      this.userService.getUsersWithQuery(query).subscribe({
        next: (res) => {
          if (res.succeeded && res.data) {
            const mapped = res.data.data.map((u: any) => ({
              id: u.id,
              name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.userName,
              firstName: u.firstName,
              lastName: u.lastName || '',
              email: u.email || '',
              role: u.roleName,
              roleName: u.roleName,
              location: this.getServiceZoneName(u.serviceZone),
              status: u.isActive ? 'Active' : 'Inactive',
              isActive: u.isActive,
              phoneNumber: u.phoneNumber || '',
              lastLogin: 'N/A',
              serviceZoneId: u.serviceZone,
              clusterAssignments: u.clusterAssignments || []
            }));

            this.data.set(mapped);
            this.totalCount.set(res.data.totalCount);
          }
          this.isLoading.set(false);
          this.isCardLoading.set(false);
          resolve();
        },
        error: (err) => {
          console.error('Failed to load users:', err);
          this.isLoading.set(false);
          this.isCardLoading.set(false);
          resolve();
        }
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

  onCardClick(title: string): void {
    if (title === 'Suspended') {
      this.openSuspendedUsers();
    } else {
      this.onStatCardClick(title);
    }
  }

  openSuspendedUsers(): void {
    this.dialog
      .open(SuspendedUsersDialog, {
        width: '640px',
        maxWidth: '95vw',
        panelClass: 'suspended-users-panel',
        autoFocus: false,
      })
      .afterClosed()
      .subscribe((changed) => {
        if (changed) {
          this.loadUsers();
          this.loadUserStats();
        }
      });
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
                  error: (err) => console.error('Failed to create employee profile:', err),
                });
              } else {
                this.loadUsers();
              }
              this.toast.success(res.messages?.join(', ') || 'User created successfully.');
              this.loadUserStats();
            } else {
              this.toast.error(res.messages?.join(', ') || 'Failed to create user');
            }
          },
          error: (err) => {
            this.toast.error(
              err.error?.messages?.join(', ') || err.message || 'Error creating user',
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
        this.userService.updateUser(row.id, result.user).subscribe({
          next: (res) => {
            if (res.succeeded) {
              if (result.employeeProfile) {
                result.employeeProfile.userId = row.id;
                const profileObservable = result.employeeProfile.id
                  ? this.employeeProfileService.updateProfile(
                      result.employeeProfile.id,
                      result.employeeProfile,
                    )
                  : this.employeeProfileService.createProfile(result.employeeProfile);

                profileObservable.subscribe({
                  next: () => this.loadUsers(),
                  error: (err) => console.error('Failed to save employee profile:', err),
                });
              } else {
                this.loadUsers();
              }
              this.toast.success('User updated successfully.');
              this.loadUserStats();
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
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '420px',
      data: {
        title: 'Delete User',
        message: 'This user will be removed from the list and can no longer log in. Their bookings and history are kept.',
        itemName: row.name,
        softDelete: true,
        allowDeactivateOption: true,
        deactivateLabel: 'Keep the user in the list but block their login.',
      },
    });

    dialogRef.afterClosed().subscribe((result: DeleteDialogResult | false) => {
      if (!result) return;

      const deactivateOnly = result.deactivateOnly;

      this.userService.deleteUser(row.id, deactivateOnly).subscribe({
        next: (res) => {
          if (res.succeeded) {
            this.loadUsers();
            this.loadUserStats();
            this.toast.success( res.messages?.join(', ') || (deactivateOnly ? 'User marked as inactive.' : 'User deleted.'),);
          } else {
            this.toast.error(res.messages?.join(', ') || 'Failed to delete user');
          }
        },
        error: (err) => {
          this.toast.error(err.error?.messages?.join(', ') || err.message || 'Error deleting user');
        },
      });
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadUsers();
  }

}
