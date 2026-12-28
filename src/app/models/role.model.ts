/**
 * Role domain model and related interfaces.
 */

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface RoleClaimResponse {
  value: string;
  description: string;
  group: string;
  selected: boolean;
}

export interface RoleClaimRequest {
  value: string;
  selected: boolean;
}

export interface CreateRoleRequest {
  name: string;
  description?: string;
  permissions?: string[];
}

export interface UpdateRoleRequest {
  id: string;
  name: string;
  description?: string;
  permissions?: string[];
}

export interface PermissionRequest {
  roleId: string;
  roleClaims: RoleClaimRequest[];
}
