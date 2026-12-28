import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';

@Injectable({ providedIn: 'root' })
export class ServiceVariantCityPricingService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getAll(
    pageSize: number = 10,
    pageNumber: number = 1,
    payload: any = {}
  ): Observable<any> {
    const data = { pageSize, pageNumber, ...payload };
    return this.http.post<any>(
      `${this.config.apiBaseUrl}/ServiceVariantCityPricing/get-all`,
      data
    );
  }

  create(request: any): Observable<any> {
    return this.http.post<any>(
      `${this.config.apiBaseUrl}/ServiceVariantCityPricing/create`,
      request
    );
  }

  update(id: string, request: any): Observable<any> {
    return this.http.put<any>(
      `${this.config.apiBaseUrl}/ServiceVariantCityPricing/update/${id}`,
      request
    );
  }

  delete(id: string): Observable<any> {
    return this.http.delete<any>(
      `${this.config.apiBaseUrl}/ServiceVariantCityPricing/delete/${id}`
    );
  }

  getById(id: string): Observable<any> {
    return this.http.get<any>(
      `${this.config.apiBaseUrl}/ServiceVariantCityPricing/getbyid/${id}`
    );
  }
}
