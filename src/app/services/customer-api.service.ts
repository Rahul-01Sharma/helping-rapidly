import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { BaseCrudService } from '../core/api/base-crud.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { APP_CONFIG } from '../core/config/app.config';
import { downloadBlob } from '../shared/utils/file-download.util';

export interface CustomerApiDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  address: string;
  locationId: string;
  totalBookings: number;
  totalSpend: number;
  isActive: boolean;
  gender: number;
  referredByCustomerId?: string;
  createdAt: string;
}

export interface CustomerFilters {
  stringSearch?: string;
  gender?: number;
  referredByCustomerId?: string;
  status?: string;
  emailStatus?: string;
  statCard?: string;
}

@Injectable({ providedIn: 'root' })
export class CustomerApiService extends BaseCrudService<CustomerApiDto> {
  protected endpoints = {
    getAll: API_ENDPOINTS.CUSTOMER.GET_ALL,
    create: API_ENDPOINTS.CUSTOMER.CREATE,
    update: (id: string) => API_ENDPOINTS.CUSTOMER.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.CUSTOMER.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.CUSTOMER.DELETE(id),
  };

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  /** Paged, backend-filtered search — used instead of loadAll() so status/emailStatus/statCard filters are respected server-side. */
  getCustomers(
    pageSize: number = 10,
    pageNumber: number = 1,
    filters: CustomerFilters = {},
  ): Observable<any> {
    const payload = { pageSize, pageNumber, ...filters };
    return this.exportHttp.post<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.CUSTOMER.GET_ALL}`,
      payload,
    );
  }


  exportExcel(filters: CustomerFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.CUSTOMER.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Customers_${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: CustomerFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.CUSTOMER.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Customers_${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
