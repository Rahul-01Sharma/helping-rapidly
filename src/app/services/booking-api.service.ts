import { inject, Injectable } from '@angular/core';
import { BaseCrudService } from '../core/api/base-crud.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { APP_CONFIG } from '../core/config/app.config';
import { downloadBlob } from '../shared/utils/file-download.util';
import { firstValueFrom } from 'rxjs';
import { BookingApiDto, ExportBookingExcelParams } from '../models/booking.model';

export type { BookingApiDto, ExportBookingExcelParams } from '../models/booking.model';

export interface BookingFilters {
  pageSize?: number;
  pageNumber?: number;
  search?: string;
  stringSearch?: string;
  addressId?: string | number;
  assignedWorkerId?: string;
  customerId?: string;
  status?: string | number | (string | number)[];
  paymentStatus?: string | number | (string | number)[];
  serviceZoneId?: string;
  serviceId?: string;
  fromDate?: string | Date;
  toDate?: string | Date;
}

@Injectable({ providedIn: 'root' })
export class BookingApiService extends BaseCrudService<BookingApiDto> {
  protected endpoints = {
    getAll: API_ENDPOINTS.BOOKING.GET_ALL,
    create: API_ENDPOINTS.BOOKING.CREATE,
    update: (id: string) => API_ENDPOINTS.BOOKING.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.BOOKING.GET_BY_ID(id),
  };

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getDispatchHistory(bookingId?: string): Promise<any[]> {
    const params: Record<string, string> = {};
    if (bookingId) params['bookingId'] = bookingId;
    return this.http.getData<any[]>(`/admin-bookings/dispatch-history`, params);
  }

  getWorkerResponses(bookingId?: string): Promise<any[]> {
    const params: Record<string, string> = {};
    if (bookingId) params['bookingId'] = bookingId;
    return this.http.getData<any[]>(`/admin-bookings/worker-responses`, params);
  }
  getWorkerOffers(
    bookingId?: string,
    filterStatus: number = 0,
    pageNumber: number = 1,
    pageSize: number = 10,
  ): Promise<any> {
    const payload: any = { filterStatus, pageNumber, pageSize };
    if (bookingId) payload.bookingId = bookingId;
    return this.http.postData<any, any>(API_ENDPOINTS.ADMIN_BOOKING.WORKER_OFFERS, payload);
  }

  redispatch(bookingId: string): Promise<any> {
    return this.http.postData<any, any>(API_ENDPOINTS.ADMIN_BOOKING.REDISPATCH, { bookingId });
  }

  forceAssign(bookingId: string, workerId: string): Promise<any> {
    return this.http.postData<any, any>(API_ENDPOINTS.ADMIN_BOOKING.FORCE_ASSIGN, { bookingId, workerId });
  }


  private normalizeExportPayload(filters: BookingFilters): BookingFilters {
    const payload: BookingFilters = { ...filters };
    if (payload.fromDate) payload.fromDate = this.toApiDate(payload.fromDate);
    if (payload.toDate) payload.toDate = this.toApiDate(payload.toDate);
    if (!payload.stringSearch && payload.search) payload.stringSearch = payload.search;
    delete payload.search;

    return Object.fromEntries(
      Object.entries(payload).filter(([, value]) => value !== undefined && value !== null && value !== ''),
    ) as BookingFilters;
  }

  private toApiDate(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
  }

  exportExcel(filters: BookingFilters = {}): Observable<void> {
    const payload = this.normalizeExportPayload(filters);
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.BOOKING.EXPORT_EXCEL}`, payload, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `booking${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: BookingFilters = {}): Observable<void> {
    const payload = this.normalizeExportPayload(filters);
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.BOOKING.EXPORT_PDF}`, payload, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `booking${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
