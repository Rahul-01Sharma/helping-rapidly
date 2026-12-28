import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { APP_CONFIG } from '../core/config/app.config';
import {
  SaveServiceChargeSheetRequest,
  ServiceChargeSheet,
  ServiceChargeSheetFilters,
  ServiceChargeSheetPage,
} from '../models/service-charge-sheet.model';
import { ApiResponse } from './service-category.service';

@Injectable({ providedIn: 'root' })
export class ServiceChargeSheetService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  getAll(filters: ServiceChargeSheetFilters): Observable<ApiResponse<ServiceChargeSheetPage>> {
    return this.http.post<ApiResponse<ServiceChargeSheetPage>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CHARGE_SHEET.GET_ALL}`,
      filters,
    );
  }

  getById(id: string): Observable<ApiResponse<ServiceChargeSheet>> {
    return this.http.get<ApiResponse<ServiceChargeSheet>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CHARGE_SHEET.GET_BY_ID(id)}`,
    );
  }

  create(request: SaveServiceChargeSheetRequest): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CHARGE_SHEET.CREATE}`,
      request,
    );
  }

  update(id: string, request: SaveServiceChargeSheetRequest): Observable<ApiResponse<unknown>> {
    return this.http.put<ApiResponse<unknown>>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_CHARGE_SHEET.UPDATE(id)}`,
      { ...request, id },
    );
  }
}
