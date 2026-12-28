import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { ApiResponse } from '../core/api/api-response.model';
import { downloadBlob } from '../shared/utils/file-download.util';

export type ReportId = 'overview' | 'revenue' | 'bookings' | 'workers' | 'customers' | 'zones' | 'quality';
export type ReportGranularity = 'Auto' | 'Day' | 'Week' | 'Month';

export interface ReportFilters {
  from: string; // yyyy-MM-dd (IST calendar day)
  to: string;
  granularity: ReportGranularity;
  serviceZoneIds: string[];
  clusterId: string | null;
  categoryId: string | null;
}

export interface ReportKpi {
  key: string;
  label: string;
  value: number;
  previous: number;
  changePercent: number | null;
  format: 'currency' | 'number' | 'percent' | 'minutes' | 'hours' | 'rating';
  higherIsBetter: boolean;
  definition: string;
  /** False for current snapshots that have no previous-period value. */
  hasComparison: boolean;
}

export interface ReportSeries { name: string; data: number[]; }
export interface ReportChart { categories: string[]; series: ReportSeries[]; }
export interface ReportSlice { name: string; value: number; secondary: number | null; }
export interface ReportMeta { periodLabel: string; granularity: string; days: number; isScoped: boolean; }

export interface TopRow { name: string; bookings: number; completed: number; revenue: number; }
export interface OverviewReport {
  meta: ReportMeta; kpis: ReportKpi[]; trend: ReportChart; statusMix: ReportSlice[];
  topServices: TopRow[]; topZones: TopRow[];
}

export interface LedgerRow {
  period: string; payments: number; gross: number; platformFee: number; gst: number;
  workerEarnings: number; refunds: number; net: number;
}
export interface RevenueReport {
  meta: ReportMeta; kpis: ReportKpi[]; trend: ReportChart; byCategory: ReportSlice[];
  byPaymentMethod: ReportSlice[]; byZone: ReportSlice[]; split: ReportSlice[]; ledger: LedgerRow[];
}

export interface ServiceOpsRow {
  service: string; category: string; bookings: number; completed: number; cancelled: number;
  unfulfilled: number; completionRate: number; avgAssignMinutes: number; revenue: number;
}
export interface BookingsReport {
  meta: ReportMeta; kpis: ReportKpi[]; trend: ReportChart; funnel: ReportSlice[];
  cancellationReasons: ReportSlice[]; heatmap: ReportSeries[]; services: ServiceOpsRow[];
}

// ---------- Workers ----------
export interface WorkerLeaderRow {
  worker: string; code: string; zone: string; jobsAssigned: number; jobsCompleted: number; completionRate: number;
  offersReceived: number; acceptanceRate: number; avgResponseMinutes: number; rating: number; reviews: number; earnings: number;
}
export interface WorkersReport {
  meta: ReportMeta; kpis: ReportKpi[]; offersTrend: ReportChart; supplyDemand: ReportChart;
  onboardingMix: ReportSlice[]; offerOutcomes: ReportSlice[]; leaderboard: WorkerLeaderRow[];
}

// ---------- Customers ----------
export interface CohortRow { cohort: string; customers: number; retention: (number | null)[]; }
export interface TopCustomerRow {
  customer: string; bookings: number; completed: number; spend: number; favouriteService: string; lastBooking: string; isNew: boolean;
}
export interface CustomersReport {
  meta: ReportMeta; kpis: ReportKpi[]; trend: ReportChart; sources: ReportSlice[]; frequency: ReportSlice[];
  cohorts: CohortRow[]; topCustomers: TopCustomerRow[];
}

// ---------- Service zones ----------
export interface ZoneScoreRow {
  zone: string; bookings: number; completed: number; completionRate: number; cancellationRate: number; unfulfilledRate: number;
  workers: number; availableWorkers: number; demandPerWorker: number; avgAssignMinutes: number; revenue: number; rating: number;
  health: 'healthy' | 'watch' | 'critical';
}
export interface ZonesReport {
  meta: ReportMeta; kpis: ReportKpi[]; coverage: ReportChart; revenueByZone: ReportSlice[];
  unfulfilledByZone: ReportSlice[]; scorecard: ZoneScoreRow[];
}

// ---------- Complaints & quality ----------
export interface OpenTicketRow {
  ticketNumber: string; subject: string; category: string; priority: string; status: string;
  bookingNumber: string; ageHours: number; escalated: boolean;
}
export interface QualityReport {
  meta: ReportMeta; kpis: ReportKpi[]; trend: ReportChart; byCategory: ReportSlice[]; byPriority: ReportSlice[];
  ratingDistribution: ReportSlice[]; openTickets: OpenTicketRow[];
}

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  private get base(): string {
    return `${this.config.apiBaseUrl}/Reports`;
  }

  private params(filters: ReportFilters, extra: Record<string, string> = {}): HttpParams {
    let params = new HttpParams()
      .set('from', filters.from)
      .set('to', filters.to)
      .set('granularity', filters.granularity);
    filters.serviceZoneIds.forEach((id) => (params = params.append('serviceZoneIds', id)));
    if (filters.clusterId) params = params.set('clusterId', filters.clusterId);
    if (filters.categoryId) params = params.set('categoryId', filters.categoryId);
    Object.entries(extra).forEach(([k, v]) => (params = params.set(k, v)));
    return params;
  }

  private async get<T>(report: ReportId, filters: ReportFilters): Promise<T> {
    try {
      const res = await firstValueFrom(
        this.http.get<ApiResponse<T>>(`${this.base}/${report}`, { params: this.params(filters) }),
      );
      if (!res.succeeded) throw new Error(res.messages?.join(' ') || 'Could not load the report.');
      return res.data;
    } catch (e) {
      throw this.toError(e);
    }
  }

  overview(filters: ReportFilters): Promise<OverviewReport> { return this.get('overview', filters); }
  revenue(filters: ReportFilters): Promise<RevenueReport> { return this.get('revenue', filters); }
  bookings(filters: ReportFilters): Promise<BookingsReport> { return this.get('bookings', filters); }
  workers(filters: ReportFilters): Promise<WorkersReport> { return this.get('workers', filters); }
  customers(filters: ReportFilters): Promise<CustomersReport> { return this.get('customers', filters); }
  zones(filters: ReportFilters): Promise<ZonesReport> { return this.get('zones', filters); }
  quality(filters: ReportFilters): Promise<QualityReport> { return this.get('quality', filters); }

  async export(report: ReportId, format: 'xlsx' | 'pdf', filters: ReportFilters): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.get(`${this.base}/export`, {
          params: this.params(filters, { report, format }),
          responseType: 'blob',
          observe: 'response',
        }),
      );
      downloadBlob(res.body!, `${report}-report.${format}`, res.headers.get('Content-Disposition'));
    } catch (e) {
      throw this.toError(e);
    }
  }

  private toError(e: unknown): Error {
    if (e instanceof HttpErrorResponse) {
      if (e.status === 403) return new Error("You don't have access to this report.");
      if (e.status === 401) return new Error('Your session has expired. Please sign in again.');
      const messages = e.error?.messages;
      return new Error(Array.isArray(messages) && messages.length ? messages.join(' ') : 'Could not load the report.');
    }
    return e instanceof Error ? e : new Error('Could not load the report.');
  }
}
