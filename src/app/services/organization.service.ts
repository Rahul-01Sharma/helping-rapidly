import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { map } from 'rxjs/operators';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { downloadBlob } from '../shared/utils/file-download.util';

@Injectable({ providedIn: 'root' })
export class OrganizationService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getAll(pageSize: number = 10, pageNumber: number = 1, payload: any = {}): Observable<any> {
    const data = { pageSize, pageNumber, ...payload };
    return this.http.post<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.GET_ALL}`, data);
  }

  create(request: any): Observable<any> {
    return this.http.post<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.CREATE}`, request);
  }

  update(id: string, request: any): Observable<any> {
    return this.http.put<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.UPDATE}`, request);
  }

  getById(id: string): Observable<any> {
    return this.http.get<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.GET_BY_ID(id)}`
    );
  }

  transferServiceZone(targetOrganizationId: string, serviceZoneId: string): Observable<any> {
    return this.http.post<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.TRANSFER_SERVICE_ZONE(targetOrganizationId, serviceZoneId)}`,
      {},
    );
  }
}
