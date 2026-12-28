import { Injectable, signal } from '@angular/core';
import { ChartData } from '../models/analytics.model';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  // Mock data has been completely removed. 
  // All dashboard charts now fetch dynamic data via DashboardService.
}
