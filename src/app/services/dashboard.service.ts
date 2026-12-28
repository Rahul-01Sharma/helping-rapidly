import { Injectable, inject, signal } from '@angular/core';
import { DashboardStats, ChartData, DashboardAnalytics } from '../models/analytics.model';
import { HttpService } from '../core/api/http.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpService);

  private readonly _stats = signal<DashboardStats>({} as DashboardStats);
  
  private readonly _revenueTrend = signal<ChartData>({ series: [], categories: [] });
  private readonly _stateRevenue = signal<ChartData>({ series: [], categories: [] });
  private readonly _complaintAnalysis = signal<ChartData>({ series: [], categories: [] });
  private readonly _workerProductivity = signal<ChartData>({ series: [], categories: [] });
  private readonly _demandAnalysis = signal<ChartData>({ series: [], categories: [] });
  private readonly _districtRevenue = signal<ChartData>({ series: [], categories: [] });
  private readonly _recentBookings = signal<any[]>([]);

  readonly stats = this._stats.asReadonly();
  
  readonly revenueTrend = this._revenueTrend.asReadonly();
  readonly stateRevenue = this._stateRevenue.asReadonly();
  readonly complaintAnalysis = this._complaintAnalysis.asReadonly();
  readonly workerProductivity = this._workerProductivity.asReadonly();
  readonly demandAnalysis = this._demandAnalysis.asReadonly();
  readonly districtRevenue = this._districtRevenue.asReadonly();
  readonly recentBookings = this._recentBookings.asReadonly();

  constructor() {
    this.loadStats();
    this.loadAnalytics();
  }

  public reloadData(startDate?: Date, endDate?: Date): Promise<any> {
    return Promise.all([
      this.loadStats(startDate, endDate),
      this.loadAnalytics(startDate, endDate)
    ]);
  }

  private async loadStats(startDate?: Date, endDate?: Date) {
    try {
      let url = API_ENDPOINTS.DASHBOARD.SUMMARY;
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate.toISOString());
      if (endDate) params.append('endDate', endDate.toISOString());
      
      const queryString = params.toString();
      if (queryString) {
        url += '?' + queryString;
      }
      
      const data = await this.http.getData<DashboardStats>(url);
      this._stats.set(data);
    } catch (error) {
      console.error('Failed to load dashboard stats', error);
    }
  }

  private async loadAnalytics(startDate?: Date, endDate?: Date) {
    try {
      let url = API_ENDPOINTS.DASHBOARD.ANALYTICS;
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate.toISOString());
      if (endDate) params.append('endDate', endDate.toISOString());
      
      const queryString = params.toString();
      if (queryString) {
        url += '?' + queryString;
      }

      const response: any = await this.http.getData<any>(url);
      const data = (response?.data || response) as DashboardAnalytics;
      if (data) {
        this._revenueTrend.set(data.revenueTrend || { series: [], categories: [] });
        this._stateRevenue.set(data.stateWiseRevenue || { series: [], categories: [] });
        this._complaintAnalysis.set(data.complaintAnalysis || { series: [], categories: [] });
        this._workerProductivity.set(data.workerProductivity || { series: [], categories: [] });
        this._districtRevenue.set(data.districtRevenue || { series: [], categories: [] });
        this._demandAnalysis.set(data.demandAnalysis || { series: [], categories: [] });
        
        // Also capture the recent bookings
        if ((data as any).recentBookings) {
          this._recentBookings.set((data as any).recentBookings);
        }
      }
    } catch (error) {
      console.error('Failed to load dashboard analytics', error);
    }
  }
}
