import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
}

export interface BookingReview {
  id: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  workerId?: string;
  workerName?: string;
  rating: number;
  reviewText: string;
  isPublic: boolean;
  createdAt: string;
}

export interface ServiceReview {
  id: string;
  serviceId: string;
  serviceName: string;
  customerId: string;
  customerName: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export interface ReviewStats {
  totalBookingReviews: number;
  totalServiceReviews: number;
  averageBookingRating: number;
  averageServiceRating: number;
}

@Injectable({
  providedIn: 'root'
})
export class ReviewService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/admin/reviews`;

  getBookingReviews(pageNumber: number, pageSize: number): Observable<PaginatedResult<BookingReview>> {
    const params = new HttpParams()
      .set('PageNumber', pageNumber.toString())
      .set('PageSize', pageSize.toString());
    return this.http.get<PaginatedResult<BookingReview>>(`${this.baseUrl}/bookings`, { params });
  }

  deleteBookingReview(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/bookings/${id}`);
  }

  updateBookingReviewVisibility(id: string, isPublic: boolean): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/bookings/${id}/visibility`, { isPublic });
  }

  getServiceReviews(pageNumber: number, pageSize: number): Observable<PaginatedResult<ServiceReview>> {
    const params = new HttpParams()
      .set('PageNumber', pageNumber.toString())
      .set('PageSize', pageSize.toString());
    return this.http.get<PaginatedResult<ServiceReview>>(`${this.baseUrl}/services`, { params });
  }

  deleteServiceReview(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/services/${id}`);
  }

  getReviewStats(): Observable<ReviewStats> {
    return this.http.get<ReviewStats>(`${this.baseUrl}/stats`);
  }
}
