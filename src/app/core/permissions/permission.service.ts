import { Injectable, signal, computed, inject } from '@angular/core';
import { NgxPermissionsService, NgxRolesService } from 'ngx-permissions';
import { UserRole, PermissionAction } from '../enums/app.enums';
import { HttpService } from '../api/http.service';
import { API_ENDPOINTS } from '../api/api-endpoints';

export interface Permission {
  module: string;
  actions: PermissionAction[];
  locationIds?: string[];
}

export interface RolePermission {
  role: UserRole;
  permissions: Permission[];
}

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private http = inject(HttpService);
  private ngxPermissions = inject(NgxPermissionsService);
  private ngxRoles = inject(NgxRolesService);

  private readonly _userPermissions = signal<Permission[]>([]);
  private readonly _userRole = signal<UserRole | null>(null);
  private readonly _permissionStrings = signal<string[]>([]);

  readonly userPermissions = computed(() => this._userPermissions());
  readonly userRole = computed(() => this._userRole());

  /** Load permissions from API after login */
  async loadPermissions(role: UserRole, roleId?: string): Promise<void> {
    this._userRole.set(role);

    try {
      if (roleId) {
        const response = await this.http.postData<{ roleId: string }, any>(
          API_ENDPOINTS.ROLE.GET_PERMISSIONS(roleId),
          { roleId }
        );
        const permissions: Permission[] = this.mapBackendPermissions(response);
        this._userPermissions.set(permissions);
      } else {
        // Use default permissions based on role
        const permissions = this.getDefaultPermissions(role);
        this._userPermissions.set(permissions);
      }

      // Sync with ngx-permissions
      this.syncNgxPermissions();
    } catch (error) {
      console.error('Failed to load permissions:', error);
      const permissions = this.getDefaultPermissions(role);
      this._userPermissions.set(permissions);
      this.syncNgxPermissions();
    }
  }

  /** Load permissions from token claims (used when role API is not available) */
  loadFromToken(permissions: string[], role: UserRole): void {
    this._userRole.set(role);
    this._permissionStrings.set(permissions);

    const mappedPermissions: Permission[] = this.mapTokenPermissions(permissions);
    this._userPermissions.set(mappedPermissions);
    this.syncNgxPermissions();
  }

  hasPermission(module: string, action: PermissionAction): boolean {
    if (this._userRole() === UserRole.SUPER_ADMIN) {
      return true;
    }
    const perm = this._userPermissions().find(p => p.module === module);
    return perm ? (perm.actions.includes(action) || perm.actions.includes('manage' as any)) : false;
  }

  hasAnyPermission(module: string, actions: PermissionAction[]): boolean {
    if (this._userRole() === UserRole.SUPER_ADMIN) {
      return true;
    }
    const perm = this._userPermissions().find(p => p.module === module);
    return perm ? (actions.some(a => perm.actions.includes(a)) || perm.actions.includes('manage' as any)) : false;
  }

  hasLocationAccess(module: string, locationId: string): boolean {
    if (this._userRole() === UserRole.SUPER_ADMIN) {
      return true;
    }
    const perm = this._userPermissions().find(p => p.module === module);
    if (!perm) return false;
    if (!perm.locationIds || perm.locationIds.length === 0) return true;
    return perm.locationIds.includes(locationId);
  }

  hasRole(role: UserRole): boolean {
    return this._userRole() === role;
  }

  hasAnyRole(roles: UserRole[]): boolean {
    return roles.includes(this._userRole()!);
  }

  clearPermissions(): void {
    this._userRole.set(null);
    this._userPermissions.set([]);
    this._permissionStrings.set([]);
    this.ngxPermissions.flushPermissions();
    this.ngxRoles.flushRoles();
  }

  private syncNgxPermissions(): void {
    this.ngxPermissions.flushPermissions();
    const permStrings: string[] = [];
    
    if (this._userRole() === UserRole.SUPER_ADMIN) {
      const allPermissions = this.getDefaultPermissions(UserRole.SUPER_ADMIN);
      allPermissions.forEach(p => {
        p.actions.forEach(a => {
          permStrings.push(`${p.module}.${a}`);
        });
      });
    } else {
      this._userPermissions().forEach(p => {
        p.actions.forEach(a => {
          permStrings.push(`${p.module}.${a}`);
        });
      });
    }
    
    this.ngxPermissions.loadPermissions(permStrings);

    const role = this._userRole();
    if (role) {
      this.ngxRoles.flushRoles();
      this.ngxRoles.addRoleWithPermissions(role, permStrings);
    }
  }

  private mapBackendPermissions(response: any): Permission[] {
    if (!response) return [];
    const permissions: Permission[] = [];
    if (Array.isArray(response)) {
      response.forEach(item => {
        permissions.push({
          module: item.module || item.claimValue || '',
          actions: item.actions || this.parseActions(item.claimType),
        });
      });
    }
    return permissions;
  }

  private mapTokenPermissions(permissions: string[]): Permission[] {
    const moduleMap = new Map<string, PermissionAction[]>();
    permissions.forEach(p => {
      const parts = p.split('.');
      let module = '';
      let actionStr = '';
      
      if (parts.length === 3 && parts[0] === 'Permissions') {
        module = parts[1].toLowerCase();
        actionStr = parts[2].toLowerCase();
      } else if (parts.length === 2) {
        module = parts[0].toLowerCase();
        actionStr = parts[1].toLowerCase();
      } else {
        return;
      }

      const action = actionStr as PermissionAction;
      if (!moduleMap.has(module)) moduleMap.set(module, []);
      moduleMap.get(module)!.push(action);
    });
    return Array.from(moduleMap.entries()).map(([module, actions]) => ({ module, actions }));
  }

  private parseActions(claimType?: string): PermissionAction[] {
    if (!claimType) return [PermissionAction.VIEW];
    return [claimType as PermissionAction];
  }

  private getDefaultPermissions(role: UserRole): Permission[] {
    const allModules = [
      'dashboard', 'users', 'roles', 'locations', 'customers', 'workers',
      'bookings', 'dispatch', 'leads', 'suppliers', 'warehouse', 'inventory',
      'complaints', 'support', 'finance', 'payroll', 'amc', 'trust-safety',
      'quality', 'analytics', 'chatbot', 'command-center', 'security',
      'service-zones', 'organization', 'servicescatalog', 'reviews'
    ];

    switch (role) {
      case UserRole.SUPER_ADMIN:
      case UserRole.CEO:
      case UserRole.TECH_ADMIN:
        return allModules.map(m => ({
          module: m,
          actions: [PermissionAction.VIEW, PermissionAction.CREATE, PermissionAction.EDIT, PermissionAction.DELETE, PermissionAction.EXPORT],
        }));
      default:
        return [];
    }
  }
}

