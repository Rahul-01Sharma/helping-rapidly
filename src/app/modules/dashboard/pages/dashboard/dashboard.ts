//////////////////dashboard.ts




import { DateRangePanelComponent, DateRangePreset } from '../../../../shared/components/date-range-panel/date-range-panel';
import { ToastService } from '../../../../services/toast.service';
import { ChartDialog } from '../../../../shared/dialogs/chart-dialog/chart-dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { ChartComponent } from 'ng-apexcharts';
import { Component, signal, computed, inject, OnInit, OnDestroy, AfterViewInit, ElementRef, NgZone, effect, ChangeDetectorRef } from '@angular/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NgApexchartsModule } from 'ng-apexcharts';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { ChartCard } from '../../../../shared/components/chart-card/chart-card';
import { DashboardService } from '../../../../services/dashboard.service';
import { AnalyticsService } from '../../../../services/analytics.service';
import { CurrencyUtils, NumberUtils } from '../../../../core/utilities/utils';
import { ChartData } from '../../../../models/analytics.model';
import { BookingService } from '../../../../services/booking.service';
import { AuthService } from '../../../../core/auth/auth.service';
import {
  ApexAxisChartSeries, ApexChart, ApexXAxis, ApexStroke, ApexFill,
  ApexTooltip, ApexLegend, ApexDataLabels, ApexGrid, ApexPlotOptions,
  ApexNonAxisChartSeries, ApexResponsive
} from 'ng-apexcharts';
import { JsonPipe, NgTemplateOutlet } from '@angular/common';

export type ChartId = 'revenueTrend' | 'stateRevenue' | 'complaint' | 'worker' | 'district' | 'demand';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DateRangePanelComponent, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule,
    MatCardModule, MatIconModule, MatButtonModule, MatMenuModule, MatDividerModule, MatProgressSpinnerModule,
    MatProgressBarModule, NgApexchartsModule, StatCard, ChartCard, NgTemplateOutlet
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private dialog = inject(MatDialog);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private ngZone = inject(NgZone);

  // ---------------------------------------------------------------------------
  // Chart reordering (enabled while the Panning button is on)
  // ---------------------------------------------------------------------------
  private readonly DEFAULT_CHART_ORDER: ChartId[] = [
    'revenueTrend', 'stateRevenue', 'complaint', 'worker', 'district', 'demand',
  ];
  private readonly ORDER_STORAGE_KEY = 'dashboard-chart-order';

  chartOrder = signal<ChartId[]>(this.loadChartOrder());
  panMode = signal(false);
  draggingId = signal<ChartId | null>(null);
  dragOverId = signal<ChartId | null>(null);

  // The dashboard layout has 2 + 3 + 1 chart slots (the last row also holds Recent Bookings)
  rowOne = computed(() => this.chartOrder().slice(0, 2));
  rowTwo = computed(() => this.chartOrder().slice(2, 5));
  rowThree = computed(() => this.chartOrder().slice(5));

  // Panning toggle shown in every chart's toolbar (turns reorder mode on/off)
  togglePan(): void {
    const next = !this.panMode();
    this.panMode.set(next);
    if (!next) {
      this.draggingId.set(null);
      this.dragOverId.set(null);
    }
  }

  // Only allow a drag to start from the card header, so panning the chart
  // data itself (drag inside the plot area) keeps working.
  onSlotMouseDown(event: MouseEvent): void {
    if (!this.panMode()) return;
    const target = event.target as HTMLElement;
    const slot = event.currentTarget as HTMLElement;
    slot.draggable = !!target.closest('mat-card-header') && !target.closest('button');
  }

  onSlotMouseUp(event: MouseEvent): void {
    (event.currentTarget as HTMLElement).draggable = false;
  }

  onDragStart(event: DragEvent, id: ChartId): void {
    if (!this.panMode()) {
      event.preventDefault();
      return;
    }
    this.draggingId.set(id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', id); // required by Firefox
    }
  }

  onDragOver(event: DragEvent, id: ChartId): void {
    if (!this.draggingId()) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    if (this.dragOverId() !== id) this.dragOverId.set(id);
  }

  onDrop(event: DragEvent, targetId: ChartId): void {
    event.preventDefault();
    const sourceId = this.draggingId();
    if (sourceId && sourceId !== targetId) {
      const order = [...this.chartOrder()];
      const from = order.indexOf(sourceId);
      const to = order.indexOf(targetId);
      if (from > -1 && to > -1) {
        [order[from], order[to]] = [order[to], order[from]];
        this.chartOrder.set(order);
        this.saveChartOrder(order);
        // Charts may land in a column of a different width, so ask Apex to re-fit
        setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
      }
    }
    this.onDragEnd(event);
  }

  onDragEnd(event: DragEvent): void {
    (event.currentTarget as HTMLElement | null)?.removeAttribute?.('draggable');
    this.draggingId.set(null);
    this.dragOverId.set(null);
  }

  private loadChartOrder(): ChartId[] {
    try {
      const saved = JSON.parse(localStorage.getItem(this.ORDER_STORAGE_KEY) ?? 'null');
      if (
        Array.isArray(saved) &&
        saved.length === this.DEFAULT_CHART_ORDER.length &&
        this.DEFAULT_CHART_ORDER.every(id => saved.includes(id))
      ) {
        return saved as ChartId[];
      }
    } catch { /* ignore corrupt/unavailable storage */ }
    return [...this.DEFAULT_CHART_ORDER];
  }

  private saveChartOrder(order: ChartId[]): void {
    try {
      localStorage.setItem(this.ORDER_STORAGE_KEY, JSON.stringify(order));
    } catch { /* storage unavailable */ }
  }

  // ApexCharts' own toolbar is hidden: it is not drawn on empty charts and drops
  // the pan tool on category charts. Every chart gets the custom toolbar
  // (Panning + menu) from dashboard.html instead.
  private readonly chartToolbar: ApexChart['toolbar'] = { show: false };

  isRefreshing: Record<string, boolean> = {};

  // CSV export used by the toolbar menu
  downloadCsv(chart: { series?: any; xaxis?: any; labels?: any }, filename: string) {
    const series: any[] = (chart.series as any[]) ?? [];
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    let rows: string[][];
    if (series.length && typeof series[0] === 'object' && series[0] !== null && 'data' in series[0]) {
      const cats: any[] = chart.xaxis?.categories ?? [];
      rows = [['Category', ...series.map(s => s.name ?? 'Series')]];
      const len = Math.max(cats.length, ...series.map(s => s.data?.length ?? 0), 0);
      for (let i = 0; i < len; i++) rows.push([cats[i] ?? i + 1, ...series.map(s => s.data?.[i] ?? '')]);
    } else {
      const labels: any[] = chart.labels ?? [];
      rows = [['Label', 'Value'], ...series.map((v, i) => [labels[i] ?? i + 1, v])];
    }
    const blob = new Blob([rows.map(r => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename + '.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  downloadChart(chartRef: any, filename: string) {
    if (!chartRef) return;
    chartRef.dataURI().then(({ imgURI }: any) => {
      const a = document.createElement('a');
      a.href = imgURI;
      a.download = filename + '.png';
      a.click();
    });
  }

  viewChart(title: string, subtitle: string, chartData: any) {
    this.dialog.open(ChartDialog, {
      width: '900px',
      data: { title, subtitle, chartData }
    });
  }

  refreshChart(id: string) {
    this.isRefreshing[id] = true;
    setTimeout(() => {
      this.isRefreshing[id] = false;
    }, 1000);
  }

  selectedDateRange = signal('Last 30 days');

  readonly datePresets: DateRangePreset[] = [
    { id: 'Today', label: 'Today' },
    { id: 'Yesterday', label: 'Yesterday' },
    { id: 'Last 7 days', label: 'Last 7 days' },
    { id: 'Last 30 days', label: 'Last 30 days' },
    { id: 'This Month', label: 'This Month' },
    { id: 'Last Month', label: 'Last Month' },
  ];
  /** Applied range, used to pre-fill the From / To calendars. */
  rangeFrom = signal<Date>(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
  rangeTo = signal<Date>(new Date());
  activeDatePreset = computed(() =>
    this.datePresets.some((p) => p.id === this.selectedDateRange()) ? this.selectedDateRange() : 'custom');
  isExporting = signal(false);
  private toast = inject(ToastService);

  

        setDateRange(range: string, menuTrigger?: any) {
    this.selectedDateRange.set(range);
    
    // Simulate visual loading state
    this.isRefreshing['revenue'] = true;
    this.isRefreshing['bookings'] = true;
    this.isRefreshing['workers'] = true;
    
    // Calculate start and end dates based on preset
    const now = new Date();
    let start: Date;
    let end: Date = new Date(); // end is usually now
    
    switch (range) {
      case 'Today':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'Yesterday':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);
        break;
      case 'Last 7 days':
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'Last 30 days':
        start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'This Month':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'Last Month':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59); // Last day of last month
        break;
      default:
        start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    
    this.rangeFrom.set(start);
    this.rangeTo.set(end);

    // Call the actual API via DashboardService
    this.dashboardService.reloadData(start, end).finally(() => {
      this.isRefreshing['revenue'] = false;
      this.isRefreshing['bookings'] = false;
      this.isRefreshing['workers'] = false;
      this.toast.success('Filtered data for ' + range);
    });

    if(menuTrigger) {
      menuTrigger.closeMenu();
    }
  }


  exportDashboard() {
    this.isExporting.set(true);
    // Simulate an API call
    setTimeout(() => {
      this.isExporting.set(false);
      this.toast.success('Dashboard report exported successfully');
    }, 1500);
  }

  private dashboardService = inject(DashboardService);
  private analyticsService = inject(AnalyticsService);
  private bookingService = inject(BookingService);
  private cdr = inject(ChangeDetectorRef);
  private authService = inject(AuthService);

  currentUserName = this.authService.currentUser()?.name ?? 'Admin';

  stats = this.dashboardService.stats;
  recentBookings = this.dashboardService.recentBookings;
  formatCurrency = CurrencyUtils.formatCompact;
  formatNumber = NumberUtils.formatCompact;

  revenueTrendChart: Partial<{
    series: ApexAxisChartSeries;
    chart: ApexChart;
    xaxis: ApexXAxis;
    stroke: ApexStroke;
    fill: ApexFill;
    tooltip: ApexTooltip;
    legend: ApexLegend;
    dataLabels: ApexDataLabels;
    grid: ApexGrid;
  }> = {};

  stateRevenueChart: Partial<{
    series: ApexAxisChartSeries;
    chart: ApexChart;
    xaxis: ApexXAxis;
    plotOptions: ApexPlotOptions;
    dataLabels: ApexDataLabels;
    grid: ApexGrid;
    tooltip: ApexTooltip;
  }> = {};

  complaintAnalysisChart: Partial<{
    series: ApexAxisChartSeries;
    chart: ApexChart;
    xaxis: ApexXAxis;
    stroke: ApexStroke;
    fill: ApexFill;
    tooltip: ApexTooltip;
    legend: ApexLegend;
    dataLabels: ApexDataLabels;
    grid: ApexGrid;
  }> = {};

  workerProductivityChart: Partial<{
    series: ApexAxisChartSeries;
    chart: ApexChart;
    xaxis: ApexXAxis;
    stroke: ApexStroke;
    tooltip: ApexTooltip;
    legend: ApexLegend;
    dataLabels: ApexDataLabels;
    grid: ApexGrid;
  }> = {};

  demandAnalysisChart: Partial<{
    series: ApexAxisChartSeries;
    chart: ApexChart;
    xaxis: ApexXAxis;
    stroke: ApexStroke;
    tooltip: ApexTooltip;
    legend: ApexLegend;
    dataLabels: ApexDataLabels;
    grid: ApexGrid;
  }> = {};

  districtRevenueChart: Partial<{
    series: ApexNonAxisChartSeries;
    chart: ApexChart;
    labels: string[];
    legend: ApexLegend;
    responsive: ApexResponsive[];
    plotOptions: ApexPlotOptions;
    dataLabels: ApexDataLabels;
  }> = {};

  constructor() {
    // Initialize empty charts synchronously so ng-apexcharts doesn't crash on undefined configs
    this.initRevenueTrendChart({ series: [], categories: [] });
    this.initStateRevenueChart({ series: [], categories: [] });
    this.initComplaintChart({ series: [], categories: [] });
    this.initWorkerChart({ series: [], categories: [] });
    this.initDemandChart({ series: [], categories: [] });
    this.initDistrictPieChart({ series: [], categories: [] });

    // React to data from the backend
    effect(() => {
      let updated = false;
      
      const revenueTrend = this.dashboardService.revenueTrend();
      if (revenueTrend && revenueTrend.categories) {
        this.initRevenueTrendChart(revenueTrend);
        updated = true;
      }

      const stateRevenue = this.dashboardService.stateRevenue();
      if (stateRevenue && stateRevenue.categories) {
        this.initStateRevenueChart(stateRevenue);
        updated = true;
      }

      const complaintAnalysis = this.dashboardService.complaintAnalysis();
      if (complaintAnalysis && complaintAnalysis.categories) {
        this.initComplaintChart(complaintAnalysis);
        updated = true;
      }

      const workerProductivity = this.dashboardService.workerProductivity();
      if (workerProductivity && workerProductivity.categories) {
        this.initWorkerChart(workerProductivity);
        updated = true;
      }

      const demandAnalysis = this.dashboardService.demandAnalysis();
      if (demandAnalysis && demandAnalysis.categories) {
        this.initDemandChart(demandAnalysis);
        updated = true;
      }

      const districtRevenue = this.dashboardService.districtRevenue();
      if (districtRevenue && districtRevenue.categories) {
        this.initDistrictPieChart(districtRevenue);
        updated = true;
      }

      if (updated) {
        this.cdr.detectChanges();
      }
    });
  }

  ngOnInit(): void {}

  private initRevenueTrendChart(data: ChartData): void {
    this.revenueTrendChart = {
      series: data.series.map(s => ({ name: s.name, data: s.data })),
      chart: { type: 'area', height: 320, toolbar: this.chartToolbar, zoom: { enabled: false }, fontFamily: 'Roboto' },
      xaxis: { categories: data.categories },
      stroke: { curve: 'smooth', width: [2, 2] },
      fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.1 } },
      tooltip: { theme: 'light' },
      legend: { position: 'top' },
      dataLabels: { enabled: false },
      grid: { borderColor: '#E2E8F0', strokeDashArray: 4 },
    };
  }

  private initStateRevenueChart(data: ChartData): void {
    this.stateRevenueChart = {
      series: data.series.map(s => ({ name: s.name, data: s.data })),
      chart: { type: 'bar', height: 320, toolbar: this.chartToolbar, zoom: { enabled: false }, fontFamily: 'Roboto' },
      xaxis: { categories: data.categories },
      plotOptions: { bar: { borderRadius: 6, columnWidth: '50%' } },
      dataLabels: { enabled: false },
      grid: { borderColor: '#E2E8F0', strokeDashArray: 4 },
      tooltip: { theme: 'light' },
    };
  }

  private initComplaintChart(data: ChartData): void {
    this.complaintAnalysisChart = {
      series: data.series.map(s => ({ name: s.name, data: s.data })),
      chart: { type: 'bar', height: 320, stacked: true, toolbar: this.chartToolbar, zoom: { enabled: false }, fontFamily: 'Roboto' },
      xaxis: { categories: data.categories },
      stroke: { width: 0 },
      fill: { opacity: 1 },
      tooltip: { theme: 'light' },
      legend: { position: 'top' },
      dataLabels: { enabled: false },
      grid: { borderColor: '#E2E8F0', strokeDashArray: 4 },
    };
  }

  private initWorkerChart(data: ChartData): void {
    this.workerProductivityChart = {
      series: data.series.map(s => ({ name: s.name, data: s.data })),
      chart: { type: 'bar', height: 320, toolbar: this.chartToolbar, zoom: { enabled: false }, fontFamily: 'Roboto' },
      xaxis: { categories: data.categories },
      stroke: { width: [0, 2] },
      tooltip: { theme: 'light' },
      legend: { position: 'top' },
      dataLabels: { enabled: false },
      grid: { borderColor: '#E2E8F0', strokeDashArray: 4 },
    };
  }

  private initDemandChart(data: ChartData): void {
    this.demandAnalysisChart = {
      series: data.series.map(s => ({ name: s.name, data: s.data })),
      chart: { type: 'line', height: 320, toolbar: this.chartToolbar, zoom: { enabled: false }, fontFamily: 'Roboto' },
      xaxis: { categories: data.categories },
      stroke: { curve: 'smooth', width: [3, 3] },
      tooltip: { theme: 'light' },
      legend: { position: 'top' },
      dataLabels: { enabled: false },
      grid: { borderColor: '#E2E8F0', strokeDashArray: 4 },
    };
  }

  private initDistrictPieChart(data: ChartData): void {
    this.districtRevenueChart = {
      series: data.series[0]?.data || [],
      chart: { type: 'donut', height: 320, fontFamily: 'Roboto', toolbar: this.chartToolbar },
      labels: data.categories,
      legend: { position: 'bottom' },
      plotOptions: { pie: { donut: { size: '65%', labels: { show: true, total: { show: true, label: 'Total', fontSize: '14px' } } } } },
      dataLabels: { enabled: true, formatter: (val: number) => `${val.toFixed(1)}%` },
      responsive: [{ breakpoint: 480, options: { chart: { width: 300 }, legend: { position: 'bottom' } } }],
    };
  }
    onCustomDateSelected(event: any, menuTrigger: any) {
    if(event.start && event.end) {
      const startStr = event.start.toLocaleDateString();
      const endStr = event.end.toLocaleDateString();
      this.selectedDateRange.set(startStr + ' - ' + endStr);
      this.rangeFrom.set(event.start);
      this.rangeTo.set(event.end);
      
      this.isRefreshing['revenue'] = true;
      this.isRefreshing['bookings'] = true;
      this.isRefreshing['workers'] = true;
      
      this.dashboardService.reloadData(event.start, event.end).finally(() => {
        this.isRefreshing['revenue'] = false;
        this.isRefreshing['bookings'] = false;
        this.isRefreshing['workers'] = false;
        this.toast.success('Filtered data for custom range');
      });
    }
    menuTrigger.closeMenu();
  }
}