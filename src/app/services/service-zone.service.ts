import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

@Injectable({ providedIn: 'root' })
export class ServiceZoneService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getAll(
    pageSize: number = 10,
    pageNumber: number = 1,
    payload: any = {}
  ): Observable<any> {
    let params = new HttpParams()
      .set('pageSize', pageSize.toString())
      .set('pageNumber', pageNumber.toString());

    if (payload.stringSearch) params = params.set('stringSearch', payload.stringSearch);
    if (payload.zoneType !== undefined && payload.zoneType !== null) {
      for (const value of Array.isArray(payload.zoneType) ? payload.zoneType : [payload.zoneType]) params = params.append('zoneType', String(value));
    }
    if (payload.parentServiceZoneId) params = params.set('parentServiceZoneId', payload.parentServiceZoneId);
    if (payload.isActive !== undefined && payload.isActive !== null) params = params.set('isActive', payload.isActive.toString());
    if (payload.isServiceable !== undefined && payload.isServiceable !== null) params = params.set('isServiceable', payload.isServiceable.toString());

    return this.http.get<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.GET_ALL}`,
      { params }
    );
  }

  create(request: any): Observable<any> {
    return this.http.post<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.CREATE}`,
      request
    );
  }

  update(id: string, request: any): Observable<any> {
    const payload = { ...request, id: id };
    return this.http.put<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.UPDATE(id)}`,
      payload
    );
  }

  delete(id: string): Observable<any> {
    return this.http.delete<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.DELETE(id)}`
    );
  }

  getById(id: string): Observable<any> {
    return this.http.get<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.GET_BY_ID(id)}`
    );
  }

  getDropdown(): Observable<any> {
    return this.http.get<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.DROPDOWN}`
    );
  }

  getTree(): Observable<any> {
    return this.http.get<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.TREE}`
    );
  }

  updateStatus(id: string, isActive: boolean): Observable<any> {
    return this.http.put<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.STATUS}`,
      { id: id, isActive: isActive }
    );
  }
}
