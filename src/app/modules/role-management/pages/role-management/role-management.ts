import { Component, inject, OnInit, signal , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ToastService } from '../../../../services/toast.service';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { sortRows } from '../../../../shared/utils/table-sort.util';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { RoleService } from '../../../../services/role.service';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { RoleDialog } from '../../dialogs/role-dialog';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';

@Component({
  selector: 'app-role-management',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatButtonModule, MatDialogModule, PageHeader, SearchBar, DataTable, StatCard, FilterPanel],
  templateUrl: './role-management.html',
  styleUrl: './role-management.scss',
})
export class RoleManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private roleService = inject(RoleService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);

  searchQuery = signal('');
  isLoading = signal(false);
  isCardLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);
  masterRoleId: string = '';
  activeCard = signal<string | null>(null);
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });


  filterConfig: FilterConfig[] = [
    { key: 'permission', label: 'Permission', type: 'select', options: [{ label: 'All permissions', value: '' }] },
  ];

  statCards = [
    { title: 'Total Roles', value: 0, icon: 'admin_panel_settings', change: 0, color: 'revenue' as const },
  ];
  columns: TableColumn[] = [
    { columnDef: 'role', header: 'Role Name', cell: (r: any) => r.role },
    { columnDef: 'description', header: 'Description', cell: (r: any) => r.description || '—' },
    { columnDef: 'permissions', header: 'Permissions', cell: (r: any) => r.permissions },
  ];

  data = signal<any[]>([]);
  allRoles: any[] = [];

  ngOnInit(): void {
    this.loadRoles();
  }

  async loadRoles(pageNumber = this.pageNumber(), pageSize = this.pageSize(), search = this.searchQuery()): Promise<void> {
    this.isLoading.set(true);
    try {
      const rolesList = await this.roleService.getAllRoles();
      const superAdmin = rolesList.find((r: any) => r.name === 'SuperAdmin');
      if (superAdmin) {
        this.masterRoleId = superAdmin.id;
      }

      this.allRoles = rolesList.map((r: any) => ({
        id: r.id,
        role: r.name,
        name: r.name,
        description: r.description || '',
        permissions: this.formatPermissions(r.permissions),
        permissionValues: Array.isArray(r.permissions) ? r.permissions : [],
      }));
      const permissions = [...new Set<string>(this.allRoles.flatMap(role => role.permissionValues))].sort();
      this.filterConfig = this.filterConfig.map(filter => filter.key === 'permission' ? {
        ...filter, options: [{ label: 'All permissions', value: '' }, ...permissions.map(value => ({ label: this.formatPermissions([value]), value }))],
      } : filter);
      this.statCards = [{ ...this.statCards[0], value: this.allRoles.length }];
      this.applyRoleFilters();
    } catch {
      this.toast.error('Failed to load roles. Please try again.');
    } finally {
      this.isLoading.set(false);
      this.isCardLoading.set(false);
    }
  }

  applyRoleFilters(): void {
    const filters = this.activeFilters();
    const normalize = (value: any) => String(value ?? '').trim().toLowerCase();
    const search = normalize(this.searchQuery());
    const matches = this.allRoles.filter(role =>
      (!filters['permission'] || role.permissionValues.includes(filters['permission'])) &&
      (!search || normalize([role.name, role.description, role.permissions, ...role.permissionValues].join(' ')).includes(search))
    );
    this.totalCount.set(matches.length);
    this.pageNumber.set(Math.min(this.pageNumber(), Math.max(1, Math.ceil(matches.length / this.pageSize()))));
    const start = (this.pageNumber() - 1) * this.pageSize();
    const sorted = sortRows(matches, this.columns, this.sortColumn(), this.sortDirection());
    this.data.set(sorted.slice(start, start + this.pageSize()));
  }


  formatPermissions(permissions: string[]): string {
    if (!permissions || permissions.length === 0) return 'None';
    
    const formatted = permissions.map(perm => {
      if (!perm) return '';
      let clean = perm.startsWith('Permissions.') ? perm.substring(12) : perm;
      const parts = clean.split('.');
      if (parts.length === 2) {
        const group = parts[0];
        const action = parts[1];
        const formatCamel = (str: string) => str.replace(/([A-Z])/g, ' $1').trim();
        return `${formatCamel(action)} ${formatCamel(group)}`;
      } else {
        return clean.replace(/([A-Z])/g, ' $1').trim();
      }
    });

    const cleanList = formatted.filter(p => !!p);
    return cleanList.join(', ');
  }




  onSearch(q: string) {
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.applyRoleFilters();
  }

  onFilterApply(filters: Record<string, any>): void {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.applyRoleFilters();
  }

  onFilterReset(): void {
    this.activeFilters.set({});
    this.pageNumber.set(1);
    this.applyRoleFilters();
  }

  onPageChange(event: PageEvent) {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.applyRoleFilters();
  }

  resetSelection() {
    this.activeCard.set(null);
    this.searchQuery.set('');
    this.pageNumber.set(1);
    this.loadRoles(1, this.pageSize(), '');
  }

  onStatCardClick(title: string) {
    this.activeCard.set(title);
    this.pageNumber.set(1);
    this.loadRoles(1, this.pageSize(), this.searchQuery());
  }

  onView(row: any) {
    this.dialog.open(RoleDialog, {
      width: '650px',
      data: { role: row, masterRoleId: this.masterRoleId, isViewMode: true }
    });
  }

  onAddNew(): void {
    const dialogRef = this.dialog.open(RoleDialog, {
      width: '650px',
      data: { masterRoleId: this.masterRoleId }
    });

    dialogRef.afterClosed().subscribe(async result => {
      if (result) {
        try {
          await this.roleService.create(result);
          this.toast.success('Role created successfully');
          this.loadRoles(this.pageNumber(), this.pageSize(), this.searchQuery());
        } catch (e: any) {
          this.toast.error(e.message || 'Failed to create role');
        }
      }
    });
  }

  onEdit(row: any): void {
    const dialogRef = this.dialog.open(RoleDialog, {
      width: '650px',
      data: { role: row, masterRoleId: this.masterRoleId }
    });

    dialogRef.afterClosed().subscribe(async result => {
      if (result) {
        try {
          await this.roleService.update(row.id, result);
          this.toast.success('Role updated successfully');
          this.loadRoles(this.pageNumber(), this.pageSize(), this.searchQuery());
        } catch (e: any) {
          this.toast.error(e.message || 'Failed to update role');
        }
      }
    });
  }

  onDelete(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Role',
        message: `Are you sure you want to delete role "${row.role}"?`,
        itemName: `${row.role}`
      }
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.roleService.delete(row.id).then(() => {
          this.toast.success('Role deleted successfully');
          this.loadRoles(this.pageNumber(), this.pageSize(), this.searchQuery());
        }).catch((e: any) => {
          this.toast.error(e.message || 'Failed to delete role');
        });
      }
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort.
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    this.pageNumber.set(1);
    this.applyRoleFilters();
  }

}
