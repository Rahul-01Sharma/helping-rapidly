import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { ServiceItem, CreateServiceRequest, UpdateServiceRequest } from '../models/service.model';
import { ApiResponse, PaginatedResult } from './service-category.service';

import { map } from 'rxjs/operators';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { downloadBlob } from '../shared/utils/file-download.util';

export interface ServiceFilters {
  stringSearch?: string;
  serviceType?: string;
  serviceTypeId?: string;
  service?: string;
  isActive?: boolean;
  requiresInspection?: boolean;
  isInstantBookable?: boolean;
  isEmergencyAvailable?: boolean;
  slug?: string;
  description?: string;
  displayOrder?: number;
  basePrice?: number;
}

@Injectable({ providedIn: 'root' })
export class ServiceItemService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  private exportHttp = inject(HttpClient);

  getServices(
    pageSize: number = 10,
    pageNumber: number = 1,
    stringSearch: string = '',
  ): Observable<ApiResponse<PaginatedResult<ServiceItem>>> {
    return this.http.post<ApiResponse<PaginatedResult<ServiceItem>>>(
      `${this.config.apiBaseUrl}/Service/get-all`,
      { pageSize, pageNumber, stringSearch: stringSearch },
    );
  }

  getServicesWithQuery(query: any): Observable<ApiResponse<PaginatedResult<ServiceItem>>> {
    return this.http.post<ApiResponse<PaginatedResult<ServiceItem>>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE.ADMIN_LIST}`,
      query,
    );
  }

  createService(request: CreateServiceRequest): Observable<ApiResponse<ServiceItem>> {
    const formData = new FormData();
    formData.append('serviceTypeId', request.serviceTypeId);
    formData.append('name', request.name);
    formData.append('slug', request.slug);
    formData.append('description', request.description || '');
    if (request.imageUrl) {
      formData.append('imageUrl', request.imageUrl);
    }
    if (request.image) {
      formData.append('image', request.image);
    }
    formData.append('durationMinutes', request.durationMinutes.toString());
    formData.append('warrantyDays', request.warrantyDays.toString());
    formData.append('requiresInspection', request.requiresInspection.toString());
    formData.append('isInstantBookable', request.isInstantBookable.toString());
    formData.append('isEmergencyAvailable', request.isEmergencyAvailable.toString());
    formData.append('displayOrder', request.displayOrder.toString());
    formData.append('isActive', request.isActive.toString());
    formData.append('basePrice', request.basePrice.toString());
    formData.append('minimumPrice', (request.minimumPrice ?? 0).toString());
    formData.append('maximumPrice', (request.maximumPrice ?? 0).toString());
    formData.append('isBiddable', (request.isBiddable ?? false).toString());

    return this.http.post<ApiResponse<ServiceItem>>(
      `${this.config.apiBaseUrl}/Service/create`,
      formData,
    );
  }

  updateService(id: string, request: UpdateServiceRequest): Observable<ApiResponse<ServiceItem>> {
    const formData = new FormData();
    formData.append('id', id);
    formData.append('serviceTypeId', request.serviceTypeId);
    formData.append('name', request.name);
    formData.append('slug', request.slug);
    formData.append('description', request.description || '');
    if (request.imageUrl) {
      formData.append('imageUrl', request.imageUrl);
    }
    if (request.image) {
      formData.append('image', request.image);
    }
    formData.append('durationMinutes', request.durationMinutes.toString());
    formData.append('warrantyDays', request.warrantyDays.toString());
    formData.append('requiresInspection', request.requiresInspection.toString());
    formData.append('isInstantBookable', request.isInstantBookable.toString());
    formData.append('isEmergencyAvailable', request.isEmergencyAvailable.toString());
    formData.append('displayOrder', request.displayOrder.toString());
    formData.append('isActive', request.isActive.toString());
    formData.append('basePrice', request.basePrice.toString());
    formData.append('minimumPrice', (request.minimumPrice ?? 0).toString());
    formData.append('maximumPrice', (request.maximumPrice ?? 0).toString());
    formData.append('isBiddable', (request.isBiddable ?? false).toString());

    return this.http.put<ApiResponse<ServiceItem>>(
      `${this.config.apiBaseUrl}/Service/update/${id}`,
      formData,
    );
  }

  deleteService(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.config.apiBaseUrl}/Service/delete/${id}`);
  }

  getById(id: string): Observable<ApiResponse<ServiceItem>> {
    return this.http.get<ApiResponse<ServiceItem>>(
      `${this.config.apiBaseUrl}/Service/getbyid/${id}`,
    );
  }

  exportExcel(filters: ServiceFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `services${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: ServiceFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `service${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
