import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import {
  ServiceType,
  CreateServiceTypeRequest,
  UpdateServiceTypeRequest,
} from '../models/service-type.model';
import { ApiResponse, PaginatedResult } from './service-category.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { downloadBlob } from '../shared/utils/file-download.util';
import { map } from 'rxjs/operators';

export interface ServiceTypeFilters {
  stringSearch?: string;
  isActive?: boolean;
  slug?: string;
  description?: string;
  displayOrder?: number;
}

@Injectable({ providedIn: 'root' })
export class ServiceTypeService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  private exportHttp = inject(HttpClient);

  getServiceTypes(
    pageSize: number = 10,
    pageNumber: number = 1,
    search: string = '',
  ): Observable<ApiResponse<PaginatedResult<ServiceType>>> {
    return this.http.post<ApiResponse<PaginatedResult<ServiceType>>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_TYPE.GET_ALL}`,
      { pageSize, pageNumber, stringSearch: search },
    );
  }

  getServiceTypesWithQuery(query: any): Observable<ApiResponse<PaginatedResult<ServiceType>>> {
    return this.http.post<ApiResponse<PaginatedResult<ServiceType>>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_TYPE.GET_ALL}`,
      query,
    );
  }

  createServiceType(request: CreateServiceTypeRequest): Observable<ApiResponse<ServiceType>> {
    const formData = new FormData();
    formData.append('subCategoryId', request.subCategoryId);
    formData.append('name', request.name);
    formData.append('slug', request.slug);
    formData.append('description', request.description || '');
    if (request.imageUrl) {
      formData.append('imageUrl', request.imageUrl);
    }
    if (request.image) {
      formData.append('image', request.image);
    }
    formData.append('displayOrder', request.displayOrder.toString());
    formData.append('isActive', request.isActive.toString());

    return this.http.post<ApiResponse<ServiceType>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_TYPE.CREATE}`,
      formData,
    );
  }

  updateServiceType(
    id: string,
    request: UpdateServiceTypeRequest,
  ): Observable<ApiResponse<ServiceType>> {
    const formData = new FormData();
    formData.append('id', id);
    formData.append('subCategoryId', request.subCategoryId);
    formData.append('name', request.name);
    formData.append('slug', request.slug);
    formData.append('description', request.description || '');
    if (request.imageUrl) {
      formData.append('imageUrl', request.imageUrl);
    }
    if (request.image) {
      formData.append('image', request.image);
    }
    formData.append('displayOrder', request.displayOrder.toString());
    formData.append('isActive', request.isActive.toString());

    return this.http.put<ApiResponse<ServiceType>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_TYPE.UPDATE(id)}`,
      formData,
    );
  }

  deleteServiceType(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_TYPE.DELETE(id)}`);
  }


  exportExcel(filters: ServiceTypeFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_TYPE.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `service-type${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: ServiceTypeFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_TYPE.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `service-type${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
