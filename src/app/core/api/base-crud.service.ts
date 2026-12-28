import { Injectable, signal, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HttpService } from './http.service';
import { PagedQuery, ApiResponse } from './api-response.model';

/**
 * Abstract base CRUD service that all entity services extend.
 * Provides signal-based state management, pagination, and standard CRUD operations.
 *
 * Subclasses must set `endpoint` to the API controller path (e.g., '/Customer/get-all').
 */
@Injectable()
export abstract class BaseCrudService<T> {
  protected http = inject(HttpService);

  /** Override in subclass: base path for the entity controller */
  protected abstract endpoints: {
    getAll: string;
    create?: string;
    update?: (id: string) => string;
    getById?: (id: string) => string;
    delete?: (id: string) => string;
  };

  // Signal-based state
  protected readonly _items = signal<T[]>([]);
  protected readonly _selectedItem = signal<T | null>(null);
  protected readonly _isLoading = signal(false);
  protected readonly _totalCount = signal(0);
  protected readonly _currentPage = signal(1);
  protected readonly _pageSize = signal(10);

  readonly items = this._items.asReadonly();
  readonly selectedItem = this._selectedItem.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly totalCount = this._totalCount.asReadonly();
  readonly currentPage = this._currentPage.asReadonly();
  readonly pageSize = this._pageSize.asReadonly();
  readonly totalPages = computed(() => Math.ceil(this._totalCount() / this._pageSize()));
  readonly isEmpty = computed(() => !this._isLoading() && this._items().length === 0);

  /** Load all items with paged query */
  async loadAll(query: PagedQuery): Promise<void> {
    this._isLoading.set(true);
    try {
      const result = await this.http.postPagedData<PagedQuery, T>(this.endpoints.getAll, query);
      this._items.set(result.data);
      this._totalCount.set(result.totalCount);
      this._currentPage.set(query.pageNumber);
      if (query.pageSize) {
        this._pageSize.set(query.pageSize);
      }
    } catch (error) {
      console.error(`Error loading ${this.endpoints.getAll}:`, error);
      this._items.set([]);
      this._totalCount.set(0);
    } finally {
      this._isLoading.set(false);
    }
  }

  /** Load a single item by ID */
  async loadById(id: string): Promise<T | null> {
    if (!this.endpoints.getById) return null;
    this._isLoading.set(true);
    try {
      const data = await this.http.getData<T>(this.endpoints.getById(id));
      this._selectedItem.set(data);
      return data;
    } catch (error) {
      console.error(`Error loading by ID:`, error);
      return null;
    } finally {
      this._isLoading.set(false);
    }
  }

  /** Create a new entity */
  async create(dto: Partial<T>): Promise<T | null> {
    if (!this.endpoints.create) return null;
    this._isLoading.set(true);
    try {
      const data = await this.http.postData<Partial<T>, T>(this.endpoints.create, dto);
      return data;
    } catch (error) {
      console.error(`Error creating:`, error);
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /** Update an existing entity */
  async update(id: string, dto: Partial<T>): Promise<T | null> {
    if (!this.endpoints.update) return null;
    this._isLoading.set(true);
    try {
      const data = await this.http.putData<Partial<T>, T>(this.endpoints.update(id), dto);
      return data;
    } catch (error) {
      console.error(`Error updating:`, error);
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /** Delete an entity */
  async delete(id: string): Promise<boolean> {
    if (!this.endpoints.delete) return false;
    this._isLoading.set(true);
    try {
      await this.http.deleteData(this.endpoints.delete(id));
      this._items.update(items => items.filter(i => (i as any).id !== id));
      this._totalCount.update(c => c - 1);
      return true;
    } catch (error) {
      console.error(`Error deleting:`, error);
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /** Clear state */
  clear(): void {
    this._items.set([]);
    this._selectedItem.set(null);
    this._totalCount.set(0);
    this._currentPage.set(1);
  }
}
