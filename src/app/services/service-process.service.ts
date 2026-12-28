import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

@Injectable({ providedIn: 'root' })
export class ServiceProcessService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getAll(
    pageSize: number = 10,
    pageNumber: number = 1,
    payload: any = {}
  ): Observable<any> {
    const data = { pageSize, pageNumber, ...payload };
    return this.http.post<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_PROCESS.GET_ALL}`,
      data
    );
  }

  create(request: any): Observable<any> {
    return this.http.post<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_PROCESS.CREATE}`,
      request
    );
  }

  update(id: string, request: any): Observable<any> {
    return this.http.put<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_PROCESS.UPDATE(id)}`,
      request
    );
  }

  delete(id: string): Observable<any> {
    return this.http.delete<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_PROCESS.DELETE(id)}`
    );
  }

  getById(id: string): Observable<any> {
    return this.http.get<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_PROCESS.GET_BY_ID(id)}`
    );
  }
}
