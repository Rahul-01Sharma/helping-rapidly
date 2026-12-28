import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

export interface AnalyticsFilter {
  startDate?: string;
  endDate?: string;
  serviceId?: string;
  zoneId?: string;
  workerId?: string;
  status?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AiAnalyticsService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl + '/Analytics';

  private buildParams(filter?: AnalyticsFilter): HttpParams {
    let params = new HttpParams();
    if (filter) {
      if (filter.startDate) params = params.set('startDate', filter.startDate);
      if (filter.endDate) params = params.set('endDate', filter.endDate);
      if (filter.serviceId) params = params.set('serviceId', filter.serviceId);
      if (filter.zoneId) params = params.set('zoneId', filter.zoneId);
      if (filter.workerId) params = params.set('workerId', filter.workerId);
      if (filter.status) params = params.set('status', filter.status);
    }
    return params;
  }

  getStats(page: string, filter?: AnalyticsFilter): Observable<any[]> {
    let endpoint = 'AnalyticsOverview';
    if (page.toLowerCase().includes('revenue')) endpoint = 'RevenueAnalytics';
    if (page.toLowerCase().includes('booking')) endpoint = 'BookingAnalytics';
    if (page.toLowerCase().includes('worker')) endpoint = 'WorkerAnalytics';
    if (page.toLowerCase().includes('customer')) endpoint = 'CustomerAnalytics';
    if (page.toLowerCase().includes('service') || page.toLowerCase().includes('zone')) endpoint = 'ServiceAnalytics';
    if (page.toLowerCase().includes('forecast')) endpoint = 'Forecast';

    return this.http.get<any>(this.baseUrl + '/' + endpoint, { params: this.buildParams(filter) }).pipe(
      map(res => {
        const data = res?.data || {};
        return [
          { title: 'Total Bookings', value: data.TotalBookings || res?.count || 0, icon: 'event_note', color: 'bookings' },
          { title: 'Total Revenue', value: data.TotalRevenue || res?.totalValue || 0, icon: 'attach_money', color: 'revenue' },
          { title: 'Total Customers', value: data.TotalCustomers || 0, icon: 'people', color: 'primary' },
          { title: 'Active Workers', value: data.TotalWorkers || 0, icon: 'engineering', color: 'workers' }
        ];
      }),
      catchError(() => of([
        { title: 'Data Unavailable', value: 'N/A', icon: 'error', color: 'complaints' }
      ]))
    );
  }

  getTableData(page: string, filter?: AnalyticsFilter): Observable<any[]> {
    let endpoint = 'AnalyticsOverview';
    if (page.toLowerCase().includes('revenue')) endpoint = 'RevenueAnalytics';
    if (page.toLowerCase().includes('booking')) endpoint = 'BookingAnalytics';
    if (page.toLowerCase().includes('worker')) endpoint = 'WorkerAnalytics';
    if (page.toLowerCase().includes('customer')) endpoint = 'CustomerAnalytics';
    if (page.toLowerCase().includes('service') || page.toLowerCase().includes('zone')) endpoint = 'ServiceAnalytics';
    if (page.toLowerCase().includes('insight')) endpoint = 'Insights';

    return this.http.get<any>(this.baseUrl + '/' + endpoint, { params: this.buildParams(filter) }).pipe(
      map(res => {
        const data = res?.data || {};
        return [
          { id: '1', name: 'Completed Bookings', status: 'Success', date: new Date().toISOString(), value: data.CompletedBookings || 0 },
          { id: '2', name: 'Cancelled Bookings', status: 'Failed', date: new Date().toISOString(), value: data.CancelledBookings || 0 },
          { id: '3', name: 'Average Order Value', status: 'Info', date: new Date().toISOString(), value: data.AverageOrderValue || 0 },
          { id: '4', name: 'Estimated Profit', status: 'Success', date: new Date().toISOString(), value: data.Profit || 0 }
        ];
      }),
      catchError(() => of([]))
    );
  }
}
