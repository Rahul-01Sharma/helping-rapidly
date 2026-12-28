import { Injectable } from '@angular/core';
import { BaseCrudService } from '../core/api/base-crud.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

/**
 * Audit service extending BaseCrudService for signal-based state management.
 * Provides loadAll(), items(), totalCount() as signals.
 */
@Injectable({ providedIn: 'root' })
export class AuditService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.AUDIT.GET_ALL,
    create: API_ENDPOINTS.AUDIT.CREATE,
    update: (id: string) => API_ENDPOINTS.AUDIT.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.AUDIT.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.AUDIT.DELETE(id),
  };

  override async loadAll(query: any): Promise<void> {
    this._isLoading.set(true);
    let items = this.getLocalItems();
    
    // Apply server-side pagination mock
    if (query.search) {
      const s = query.search.toLowerCase();
      items = items.filter((i: any) => 
        (i.id || '').toLowerCase().includes(s) || 
        (i.user || '').toLowerCase().includes(s) || 
        (i.description || '').toLowerCase().includes(s)
      );
    }
    
    this._items.set(items);
    this._totalCount.set(items.length);
    this._isLoading.set(false);
  }

  getLocalItems() {
    const key = 'audit_db';
    let data = localStorage.getItem(key);
    if (!data) {
      const seed = [
        { id: 'EVT-001', type: 'Login', user: 'System', description: 'System startup', ip: '127.0.0.1', timestamp: new Date().toISOString(), severity: 'Info' },
        { id: 'EVT-002', type: 'Failed Login', user: 'admin', description: 'Invalid password', ip: '192.168.1.45', timestamp: new Date().toISOString(), severity: 'Warning' },
        { id: 'EVT-003', type: 'Create', user: '8888888888', description: 'Created new booking', ip: '192.168.1.100', timestamp: new Date().toISOString(), severity: 'Info' },
        { id: 'EVT-004', type: 'Delete', user: 'System', description: 'Purged old logs', ip: '127.0.0.1', timestamp: new Date().toISOString(), severity: 'Critical' },
        { id: 'EVT-005', type: 'Export', user: '7777777777', description: 'Exported user list', ip: '192.168.1.15', timestamp: new Date().toISOString(), severity: 'Warning' }
      ];
      localStorage.setItem(key, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(data);
  }
}
