import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { map } from 'rxjs/operators';

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: 'Percentage' | 'FixedAmount';
  discountValue: number;
  maximumDiscount?: number;
  minimumOrderAmount?: number;
  startDate: string;
  endDate: string;
  usageLimit?: number;
  perCustomerLimit?: number;
  isActive: boolean;
  usedCount: number;
}

export interface CouponStats {
  totalCoupons: number;
  activeCoupons: number;
}

@Injectable({ providedIn: 'root' })
export class CouponService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);
  private baseUrl = this.config.apiBaseUrl + '/admin/coupons';

  getAll(page: number, size: number): Observable<{ data: Coupon[], totalCount: number }> {
    let params = new HttpParams().set('PageNumber', page).set('PageSize', size);
    return this.http.get<any>(this.baseUrl, { params }).pipe(
      map(res => {
        return { data: res.data || res.items || res, totalCount: res.totalCount || res.total || res.length || 0 };
      })
    );
  }

  getById(id: string): Observable<Coupon> {
    return this.http.get<any>(`${this.baseUrl}/${id}`).pipe(map(res => res.data || res));
  }

  create(coupon: Partial<Coupon>): Observable<Coupon> {
    return this.http.post<any>(this.baseUrl, coupon).pipe(map(res => res.data || res));
  }

  update(id: string, coupon: Partial<Coupon>): Observable<Coupon> {
    return this.http.put<any>(`${this.baseUrl}`, { ...coupon, id }).pipe(map(res => res.data || res));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  updateStatus(id: string, isActive: boolean): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/status`, { id, isActive });
  }

  getStats(): Observable<CouponStats> {
    return this.http.get<any>(`${this.baseUrl}/stats`).pipe(map(res => res.data || res));
  }
}

