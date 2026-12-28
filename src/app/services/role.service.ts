import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { BaseCrudService } from '../core/api/base-crud.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { ApiResponse } from '../core/api/api-response.model';

/**
 * Role claim/permission response from the backend.
 */
export interface RoleClaimResponse {
  value: string;
  description: string;
  group: string;
  selected: boolean;
}

/**
 * Role service extending BaseCrudService for signal-based state management.
 * Provides loadAll(), items(), totalCount() as signals, plus role-specific methods.
 */
@Injectable({ providedIn: 'root' })
export class RoleService extends BaseCrudService<any> {
  async getAllRoles(): Promise<any[]> {
    const roles = new Map<string, any>();
    let received = 0;
    let pageNumber = 1;
    while (true) {
      const page = await this.http.postPagedData<any, any>(this.endpoints.getAll, {
        pageSize: 100, pageNumber, stringSearch: '', sortColumn: 'name', sortOrder: 'asc',
      });
      if (!page || !Array.isArray(page.data)) throw new Error('Invalid role response');
      const previousSize = roles.size;
      for (const role of page.data) roles.set(role.id, role);
      received += page.data.length;
      if (received >= page.totalCount) break;
      if (!page.data.length || roles.size === previousSize) throw new Error('Incomplete role response');
      pageNumber++;
    }
    return [...roles.values()];
  }
  protected override endpoints = {
    getAll: API_ENDPOINTS.ROLE.GET_ALL,
    create: API_ENDPOINTS.ROLE.SAVE,
    update: (id: string) => API_ENDPOINTS.ROLE.SAVE,
    getById: (id: string) => `/Role/getbyid/${id}`,
    delete: (id: string) => `/Role/delete/${id}`,
  };

  /**
   * Override loadAll to make a POST request since backend roles are now paged.
   */
  override async loadAll(query?: any): Promise<void> {
    this._isLoading.set(true);
    try {
      const payload = {
        pageSize: 10,
        pageNumber: 1,
        stringSearch: '',
        sortColumn: 'name',
        sortOrder: 'asc',
        ...(query ?? {}),
      };
      const response = await this.http.postPagedData<any, any>(this.endpoints.getAll, payload);
      if (response && response.data) {
        this._items.set(response.data);
        this._totalCount.set(response.totalCount);
      } else {
        this._items.set([]);
        this._totalCount.set(0);
      }
    } catch (error) {
      console.error('Failed to load roles:', error);
      this._items.set([]);
      this._totalCount.set(0);
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Override create to POST to /Role/save.
   */
  override async create(dto: any): Promise<any> {
    this._isLoading.set(true);
    try {
      const response = await firstValueFrom(
        this.http.post<any>(this.endpoints.create, dto)
      );
      return response;
    } catch (error) {
      console.error('Failed to create role:', error);
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Override update to POST to /Role/save.
   */
  override async update(id: string, dto: any): Promise<any> {
    this._isLoading.set(true);
    try {
      const payload = { ...dto, id };
      const response = await firstValueFrom(
        this.http.post<any>(this.endpoints.update(id), payload)
      );
      return response;
    } catch (error) {
      console.error('Failed to update role:', error);
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Get role permissions/claims for a given role.
   * Returns Observable for subscribe-based usage in dialogs.
   */
  getRolePermissions(roleId: string): Observable<ApiResponse<{ roleClaims: RoleClaimResponse[] }>> {
    return this.http.get<{ roleClaims: RoleClaimResponse[] }>(
      API_ENDPOINTS.ROLE.GET_PERMISSIONS(roleId)
    );
  }

  /**
   * Update permissions for a role.
   */
  async updatePermissions(roleId: string, claims: { value: string; selected: boolean }[]): Promise<any> {
    return this.http.putData(API_ENDPOINTS.ROLE.UPDATE_PERMISSIONS, { roleId, roleClaims: claims });
  }
}
