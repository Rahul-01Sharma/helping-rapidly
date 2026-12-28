import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { WorkerProductRequest } from '../models/supplier-request';
import { API_ENDPOINTS } from '../../../core/api/api-endpoints';
import { APP_CONFIG } from '../../../core/config/app.config';
import { downloadBlob } from '../../../shared/utils/file-download.util';

export interface SupplierRequestFilters {
  status?: number | number[];
  stringSearch?: string;
}

export interface PaginatedResponse<T> {
  data: {
    data: T[];
    totalCount: number;
    pageNumber: number;
    pageSize: number;
  };
  messages: string[];
  succeeded: boolean;
}

export interface Result<T> {
  data: T;
  messages: string[];
  succeeded: boolean;
}

export interface WorkerProductRequestStats {
  totalRequests: number;
  pendingRequests: number;
  acceptedRequests: number;
}

@Injectable({
  providedIn: 'root'
})
export class SupplierRequestsService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getAllRequests(pageNumber: number = 1, pageSize: number = 100, status?: number | number[], stringSearch?: string): Observable<PaginatedResponse<WorkerProductRequest>> {
    const payload: any = { pageNumber, pageSize };
    if (status !== undefined && status !== null && (Array.isArray(status) || !isNaN(status))) {
      payload.status = status;
    }
    if (stringSearch) {
      payload.stringSearch = stringSearch;
    }
    return this.http.post<PaginatedResponse<WorkerProductRequest>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SUPPLIER_REQUEST.GET_ALL}`,
      payload,
    );
  }

  getStats(): Observable<Result<WorkerProductRequestStats>> {
    return this.http.get<Result<WorkerProductRequestStats>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SUPPLIER_REQUEST.STATS}`,
    );
  }

  updateRequestStatus(id: string, status: number): Observable<Result<string>> {
    return this.http.put<Result<string>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SUPPLIER_REQUEST.UPDATE_STATUS}`,
      { requestId: id, status },
    );
  }

  exportExcel(filters: SupplierRequestFilters = {}): Observable<void> {
    return this.exportFile(
      API_ENDPOINTS.SUPPLIER_REQUEST.EXPORT_EXCEL,
      filters,
      'xlsx',
    );
  }

  exportPdf(filters: SupplierRequestFilters = {}): Observable<void> {
    return this.exportFile(API_ENDPOINTS.SUPPLIER_REQUEST.EXPORT_PDF, filters, 'pdf');
  }

  private exportFile(
    endpoint: string,
    filters: SupplierRequestFilters,
    extension: 'xlsx' | 'pdf',
  ): Observable<void> {
    return this.http
      .post(`${this.config.apiBaseUrl}${endpoint}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const contentDisposition = response.headers.get('content-disposition');
          downloadBlob(
            response.body as Blob,
            `Supplier_Requests_${new Date().toISOString().slice(0, 10)}.${extension}`,
            contentDisposition,
          );
        }),
      );
  }
}
