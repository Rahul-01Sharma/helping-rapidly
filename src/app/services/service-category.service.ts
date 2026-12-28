import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, defer, firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { BaseCrudService } from '../core/api/base-crud.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { HttpService } from '../core/api/http.service';
import { downloadBlob } from '../shared/utils/file-download.util';
import { map } from 'rxjs/operators';
import {
  ServiceCategory,
  CreateServiceCategoryRequest,
  UpdateServiceCategoryRequest,
} from '../models/service-category.model';

export interface ApiResponse<T> {
  succeeded: boolean;
  messages: string[];
  data: T;
}

export interface PaginatedResult<T> {
  data: T[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
}
export interface ServiceFilters {
  stringSearch?: string;
  isActive?: boolean;
  slug?: string;
  description?: string;
  displayOrder?: number;
}

@Injectable({ providedIn: 'root' })
export class ServiceCategoryService {
  getAllCategoryOptions(): Observable<ServiceCategory[]> {
    return defer(async () => {
      const categories = new Map<string, ServiceCategory>();
      let pageNumber = 1;
      let received = 0;
      while (true) {
        const response = await firstValueFrom(this.getServiceCategoriesWithQuery({ pageNumber, pageSize: 100 }));
        if (!response.succeeded || !response.data) throw new Error('Unable to load service categories');
        const page = response.data;
        const items = page.data ?? [];
        const previousSize = categories.size;
        for (const category of items) categories.set(category.id, category);
        received += items.length;
        if (received >= page.totalCount || pageNumber >= page.totalPages) break;
        if (!items.length || categories.size === previousSize) throw new Error('Incomplete service category response');
        pageNumber++;
      }
      return [...categories.values()].sort((a, b) => a.name.localeCompare(b.name));
    });
  }

  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  private exportHttp = inject(HttpClient);

  getServiceCategories(
    pageSize: number = 10,
    pageNumber: number = 1,
    search: string = '',
  ): Observable<ApiResponse<PaginatedResult<ServiceCategory>>> {
    return this.http.post<ApiResponse<PaginatedResult<ServiceCategory>>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CATEGORY.ADMIN_LIST}`,
      { pageSize, pageNumber, stringSearch: search },
    );
  }

  getServiceCategoriesWithQuery(
    query: any,
  ): Observable<ApiResponse<PaginatedResult<ServiceCategory>>> {
    return this.http.post<ApiResponse<PaginatedResult<ServiceCategory>>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CATEGORY.ADMIN_LIST}`,
      query,
    );
  }

  createServiceCategory(
    request: CreateServiceCategoryRequest,
  ): Observable<ApiResponse<ServiceCategory>> {
    const formData = new FormData();
    formData.append('name', request.name);
    formData.append('slug', request.slug);
    formData.append('description', request.description || '');
    if (request.icon) {
      formData.append('icon', request.icon);
    }
    formData.append('displayOrder', request.displayOrder.toString());
    formData.append('isActive', request.isActive.toString());

    return this.http.post<ApiResponse<ServiceCategory>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CATEGORY.CREATE}`,
      formData,
    );
  }

  updateServiceCategory(
    id: string,
    request: UpdateServiceCategoryRequest,
  ): Observable<ApiResponse<ServiceCategory>> {
    const formData = new FormData();
    formData.append('id', id);
    formData.append('name', request.name);
    formData.append('slug', request.slug);
    formData.append('description', request.description || '');
    if (request.icon) {
      formData.append('icon', request.icon);
    }
    formData.append('displayOrder', request.displayOrder.toString());
    formData.append('isActive', request.isActive.toString());

    return this.http.put<ApiResponse<ServiceCategory>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CATEGORY.UPDATE(id)}`,
      formData,
    );
  }

  deleteServiceCategory(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CATEGORY.DELETE(id)}`,
    );
  }


  exportExcel(filters: ServiceFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CATEGORY.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `service-category${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: ServiceFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CATEGORY.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `services-category${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
