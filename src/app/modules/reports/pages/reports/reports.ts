import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { AfterViewInit, Component, DestroyRef, ElementRef, OnInit, ViewChild, WritableSignal, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { NgApexchartsModule } from 'ng-apexcharts';
import { firstValueFrom } from 'rxjs';
import { DateRangePanelComponent, DateRangeApplied } from '../../../../shared/components/date-range-panel/date-range-panel';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { ToastService } from '../../../../services/toast.service';
import { PermissionService } from '../../../../core/permissions/permission.service';
import { ServiceZoneApiService } from '../../../../services/api-services';
import { ClusterService } from '../../../../services/cluster.service';
import { HttpClient } from '@angular/common/http';
import { APP_CONFIG } from '../../../../core/config/app.config';
import {
  BookingsReport,
  CustomersReport,
  QualityReport,
  WorkersReport,
  ZonesReport,
  OverviewReport,
  ReportFilters,
  ReportGranularity,
  ReportId,
  ReportKpi,
  ReportsService,
  RevenueReport,
} from '../../../../services/reports.service';

type TabId = ReportId;
type PresetId = '7d' | '30d' | '90d' | 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'custom';

interface Option { id: string; name: string; }

/** Brand-aligned series palette (brand red first, then neutral, success, warning, info). */
const PALETTE = ['#e60000', '#0f766e', '#f59e0b', '#2563eb', '#7c3aed', '#64748b', '#db2777', '#16a34a'];

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [StatCard, FilterPanel, DateRangePanelComponent,
    DatePipe, DecimalPipe, NgTemplateOutlet, FormsModule,
    MatIconModule, MatButtonModule, MatFormFieldModule, MatSelectModule, MatDatepickerModule,
    MatInputModule, MatTooltipModule, MatMenuModule, NgApexchartsModule, PageHeader,
  ],
  templateUrl: './reports.html',
  styleUrl: './reports.scss',
})
export class ReportsPage implements OnInit, AfterViewInit {
  readonly filtersExpanded = signal(false);
  private reports = inject(ReportsService);
  private toast = inject(ToastService);
  private permissions = inject(PermissionService);
  private zoneService = inject(ServiceZoneApiService);
  private clusterService = inject(ClusterService);
  private http = inject(HttpClient);
  private appConfig = inject(APP_CONFIG);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly canSeeRevenue = this.permissions.hasPermission('finance', 'view' as any);

  readonly tabs: { id: TabId; label: string; icon: string; soon?: boolean; locked?: boolean }[] = [
    { id: 'overview', label: 'Overview', icon: 'dashboard' },
    { id: 'revenue', label: 'Revenue & Finance', icon: 'payments', locked: !this.canSeeRevenue },
    { id: 'bookings', label: 'Bookings & Operations', icon: 'event_available' },
    { id: 'workers', label: 'Workers', icon: 'engineering' },
    { id: 'customers', label: 'Customers', icon: 'groups' },
    { id: 'zones', label: 'Service Zones', icon: 'map' },
    { id: 'quality', label: 'Complaints & Quality', icon: 'verified' },
  ];

  readonly presets: { id: PresetId; label: string }[] = [
    { id: '7d', label: '7 days' },
    { id: '30d', label: '30 days' },
    { id: '90d', label: '90 days' },
    { id: 'thisMonth', label: 'This month' },
    { id: 'lastMonth', label: 'Last month' },
    { id: 'thisQuarter', label: 'This quarter' },
  ];

  readonly granularities: { id: ReportGranularity; label: string }[] = [
    { id: 'Auto', label: 'Auto' },
    { id: 'Day', label: 'Daily' },
    { id: 'Week', label: 'Weekly' },
    { id: 'Month', label: 'Monthly' },
  ];

  // ---- state ----
  activeTab = signal<TabId>('overview');
  preset = signal<PresetId>('30d');
  fromDate = signal<Date>(this.daysAgo(29));
  toDate = signal<Date>(this.today());
  granularity = signal<ReportGranularity>('Auto');
  zoneIds = signal<string[]>([]);
  clusterId = signal<string | null>(null);
  categoryId = signal<string | null>(null);

  // Tab strip scrolling
  @ViewChild('tabStrip') private tabStrip?: ElementRef<HTMLElement>;
  canScrollLeft = signal(false);
  canScrollRight = signal(false);

  // Search text inside each filter dropdown
  zoneSearch = signal('');
  clusterSearch = signal('');
  categorySearch = signal('');
  granularitySearch = signal('');

  @ViewChild('dateTrigger') private dateTrigger?: MatMenuTrigger;
  readonly maxDate = this.today();

  readonly presetLabel = computed(() =>
    this.preset() === 'custom' ? 'Custom' : this.presets.find((p) => p.id === this.preset())?.label ?? 'Custom',
  );

  readonly rangeLabel = computed(() => {
    const from = this.fromDate();
    const to = this.toDate();
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
    const sameYear = from.getFullYear() === to.getFullYear();
    const left = from.toLocaleDateString('en-IN', sameYear ? opts : { ...opts, year: 'numeric' });
    const right = to.toLocaleDateString('en-IN', { ...opts, year: 'numeric' });
    return `${left} – ${right}`;
  });

  readonly zoneTriggerLabel = computed(() => {
    const ids = this.zoneIds();
    if (ids.length === 0) return '';
    const first = this.zones().find((z) => z.id === ids[0])?.name ?? '1 zone';
    return ids.length === 1 ? first : `${first} +${ids.length - 1} more`;
  });

  zones = signal<Option[]>([]);
  clusters = signal<Option[]>([]);
  categories = signal<Option[]>([]);

  isLoading = signal(false);
  error = signal('');
  exporting = signal<'xlsx' | 'pdf' | null>(null);
  isDark = signal(document.documentElement.classList.contains('dark'));

  overview = signal<OverviewReport | null>(null);
  revenue = signal<RevenueReport | null>(null);
  bookings = signal<BookingsReport | null>(null);
  workersReport = signal<WorkersReport | null>(null);
  customersReport = signal<CustomersReport | null>(null);
  zonesReport = signal<ZonesReport | null>(null);
  qualityReport = signal<QualityReport | null>(null);

  /** Loader + result signal for every report tab. */
  private readonly sources: Record<ReportId, { load: (f: ReportFilters) => Promise<any>; data: WritableSignal<any> }> = {
    overview: { load: (f) => this.reports.overview(f), data: this.overview },
    revenue: { load: (f) => this.reports.revenue(f), data: this.revenue },
    bookings: { load: (f) => this.reports.bookings(f), data: this.bookings },
    workers: { load: (f) => this.reports.workers(f), data: this.workersReport },
    customers: { load: (f) => this.reports.customers(f), data: this.customersReport },
    zones: { load: (f) => this.reports.zones(f), data: this.zonesReport },
    quality: { load: (f) => this.reports.quality(f), data: this.qualityReport },
  };

  /** One chip per active filter value (each selected zone gets its own chip). */
  readonly activeChips = computed(() => {
    const chips: { key: string; label: string; value: string }[] = [];
    for (const id of this.zoneIds()) {
      chips.push({ key: `zone:${id}`, label: 'Zone', value: this.zones().find((z) => z.id === id)?.name ?? 'Selected zone' });
    }
    const cluster = this.clusterId();
    if (cluster) chips.push({ key: 'cluster', label: 'Cluster', value: this.clusters().find((c) => c.id === cluster)?.name ?? 'Selected cluster' });
    const category = this.categoryId();
    if (category) chips.push({ key: 'category', label: 'Category', value: this.categories().find((c) => c.id === category)?.name ?? 'Selected category' });
    if (this.granularity() !== 'Auto') {
      chips.push({ key: 'granularity', label: 'Group by', value: this.granularities.find((g) => g.id === this.granularity())?.label ?? '' });
    }
    return chips;
  });

  readonly activeFilterCount = computed(
    () => (this.zoneIds().length ? 1 : 0) + (this.clusterId() ? 1 : 0) + (this.categoryId() ? 1 : 0),
  );

  readonly summaryKpis = computed(() => this.sources[this.activeTab()].data()?.kpis ?? []);
  readonly reportFilterConfig = computed<FilterConfig[]>(() => [
    { key: 'zoneIds', label: 'Service zones', type: 'select', multiple: true, options: this.zones().map(z => ({value: z.id, label: z.name})) },
    { key: 'clusterId', label: 'Cluster', type: 'select', options: [{value: '', label: 'All clusters'}, ...this.clusters().map(c => ({value: c.id, label: c.name}))] },
    { key: 'categoryId', label: 'Service category', type: 'select', options: [{value: '', label: 'All categories'}, ...this.categories().map(c => ({value: c.id, label: c.name}))] },
    { key: 'granularity', label: 'Group by', type: 'select', options: this.granularities.map(g => ({value: g.id, label: g.label})) },
  ]);
  readonly reportFilterValues = computed(() => ({
    ...(this.zoneIds().length ? { zoneIds: this.zoneIds() } : {}),
    ...(this.clusterId() ? { clusterId: this.clusterId() } : {}),
    ...(this.categoryId() ? { categoryId: this.categoryId() } : {}),
    ...(this.granularity() !== 'Auto' ? { granularity: this.granularity() } : {}),
  }));
  kpiIcon(k: ReportKpi): string {
    const label = k.label.toLowerCase();
    if (/revenue|collected|earning|fee|refund|value|payment/.test(label)) return 'payments';
    if (/worker/.test(label)) return 'engineering';
    if (/customer/.test(label)) return 'group';
    if (/rating/.test(label)) return 'star';
    if (/cancel|complaint|fail/.test(label)) return 'report_problem';
    if (/completion|success/.test(label)) return 'check_circle';
    return 'insights';
  }
  kpiComparison(k: ReportKpi): string {
    if (!k.hasComparison) return 'Current period';
    const change = k.changePercent === null ? 'New' : (k.changePercent > 0 ? '+' : '') + k.changePercent + '%';
    return change + ' · vs ' + this.formatKpi(k, k.previous);
  }
  applyReportFilters(filters: Record<string, any>): void {
    this.zoneIds.set(filters['zoneIds'] ?? []);
    this.clusterId.set(filters['clusterId'] || null);
    this.categoryId.set(filters['categoryId'] || null);
    this.granularity.set(filters['granularity'] || 'Auto');
    this.refresh();
  }
  readonly meta = computed(() => this.sources[this.activeTab()].data()?.meta ?? null);

  /** Every tab is a data tab now; kept so the template/export guards stay readable. */
  readonly isDataTab = computed(() => this.activeTab() in this.sources);

  /** True until the active tab has data for the first time (shows the skeleton). */
  readonly firstLoad = computed(() => this.isLoading() && !this.sources[this.activeTab()].data());

  private loadToken = 0;

  ngAfterViewInit(): void {
    const strip = this.tabStrip?.nativeElement;
    if (!strip) return;
    const observer = new ResizeObserver(() => this.updateTabScroll());
    observer.observe(strip);
    this.destroyRef.onDestroy(() => observer.disconnect());
    setTimeout(() => this.scrollActiveTabIntoView('auto'));
  }

  async ngOnInit(): Promise<void> {
    this.watchTheme();
    this.readUrl();
    this.loadFilterOptions();
    await this.load();
  }

  // =========================================================
  // Filters
  // =========================================================

  applyPreset(id: PresetId): void {
    const today = this.today();
    let from = today;
    let to = today;
    switch (id) {
      case '7d': from = this.daysAgo(6); break;
      case '30d': from = this.daysAgo(29); break;
      case '90d': from = this.daysAgo(89); break;
      case 'thisMonth': from = new Date(today.getFullYear(), today.getMonth(), 1); break;
      case 'lastMonth':
        from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        to = new Date(today.getFullYear(), today.getMonth(), 0);
        break;
      case 'thisQuarter': from = new Date(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3, 1); break;
    }
    this.preset.set(id);
    this.fromDate.set(from);
    this.toDate.set(to);
    this.refresh();
  }

  onDateChange(from: Date | null, to: Date | null): void {
    if (!from || !to) return;
    const days = Math.round((to.getTime() - from.getTime()) / 86400000) + 1;
    if (days > 366) {
      this.toast.warning('Please choose a range of 366 days or less.');
      return;
    }
    this.preset.set('custom');
    this.fromDate.set(from);
    this.toDate.set(to);
    this.refresh();
  }

  /** Preset chosen from the date dropdown: apply immediately and close. */
  choosePreset(id: PresetId): void {
    this.applyPreset(id);
    this.dateTrigger?.closeMenu();
  }

  applyCustomRange(range: DateRangeApplied): void {
    this.onDateChange(range.start, range.end);
  }

  matches(name: string, query: string): boolean {
    const q = query.trim().toLowerCase();
    return !q || name.toLowerCase().includes(q);
  }

  noMatch(options: Option[], query: string): boolean {
    return !!query.trim() && options.length > 0 && !options.some((o) => this.matches(o.name, query));
  }

  /** Focus the search box when a dropdown opens; clear it when it closes. */
  onPanelToggle(opened: boolean, search: WritableSignal<string>): void {
    if (!opened) {
      search.set('');
      return;
    }
    setTimeout(() => document.querySelector<HTMLInputElement>('.report-select-panel .select-search input')?.focus());
  }

  setGranularity(value: ReportGranularity): void { this.granularity.set(value); this.refresh(); }
  setZones(ids: string[]): void { this.zoneIds.set(ids); this.refresh(); }
  setCluster(id: string | null): void { this.clusterId.set(id); this.refresh(); }
  setCategory(id: string | null): void { this.categoryId.set(id); this.refresh(); }

  clearFilters(): void {
    this.zoneIds.set([]);
    this.clusterId.set(null);
    this.categoryId.set(null);
    this.granularity.set('Auto');
    this.refresh();
  }

  removeChip(key: string): void {
    if (key.startsWith('zone:')) {
      const id = key.slice(5);
      this.zoneIds.update((ids) => ids.filter((x) => x !== id));
    } else if (key === 'cluster') {
      this.clusterId.set(null);
    } else if (key === 'category') {
      this.categoryId.set(null);
    } else if (key === 'granularity') {
      this.granularity.set('Auto');
    }
    this.refresh();
  }

  selectTab(tab: TabId): void {
    const def = this.tabs.find((t) => t.id === tab);
    if (!def || def.locked) return;
    this.activeTab.set(tab);
    this.writeUrl();
    this.scrollActiveTabIntoView('smooth');
    if (this.isDataTab() && !this.currentData()) this.load();
  }

  /** Shows the arrow / fade on a side only when more tabs are hidden there. */
  updateTabScroll(): void {
    const el = this.tabStrip?.nativeElement;
    if (!el) return;
    this.canScrollLeft.set(el.scrollLeft > 2);
    this.canScrollRight.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }

  scrollTabs(direction: 1 | -1): void {
    const el = this.tabStrip?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(160, el.clientWidth * 0.6), behavior: 'smooth' });
  }

  /** Vertical mouse wheel scrolls the tab strip sideways. */
  onTabWheel(event: WheelEvent): void {
    const el = this.tabStrip?.nativeElement;
    if (!el || el.scrollWidth <= el.clientWidth || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    el.scrollLeft += event.deltaY;
  }

  private scrollActiveTabIntoView(behavior: ScrollBehavior): void {
    const el = this.tabStrip?.nativeElement;
    const active = el?.querySelector<HTMLElement>(`[data-tab="${this.activeTab()}"]`);
    if (!el || !active) return;
    const left = active.offsetLeft - 48;
    const right = active.offsetLeft + active.offsetWidth + 48;
    if (left < el.scrollLeft) el.scrollTo({ left, behavior });
    else if (right > el.scrollLeft + el.clientWidth) el.scrollTo({ left: right - el.clientWidth, behavior });
    this.updateTabScroll();
  }

  private refresh(): void {
    Object.values(this.sources).forEach((source) => source.data.set(null));
    this.writeUrl();
    this.load();
  }

  private currentData(): unknown {
    return this.sources[this.activeTab()].data();
  }

  private filters(): ReportFilters {
    return {
      from: this.iso(this.fromDate()),
      to: this.iso(this.toDate()),
      granularity: this.granularity(),
      serviceZoneIds: this.zoneIds(),
      clusterId: this.clusterId(),
      categoryId: this.categoryId(),
    };
  }

  // =========================================================
  // Loading
  // =========================================================

  async load(): Promise<void> {
    if (!this.isDataTab()) return;
    const tab = this.activeTab() as ReportId;
    const token = ++this.loadToken;
    this.isLoading.set(true);
    this.error.set('');
    try {
      const source = this.sources[tab];
      const data = await source.load(this.filters());
      if (token === this.loadToken) source.data.set(data);
    } catch (e: any) {
      if (token === this.loadToken) this.error.set(e?.message || 'Could not load the report.');
    } finally {
      if (token === this.loadToken) this.isLoading.set(false);
    }
  }

  async export(format: 'xlsx' | 'pdf'): Promise<void> {
    if (!this.isDataTab() || this.exporting()) return;
    this.exporting.set(format);
    try {
      await this.reports.export(this.activeTab() as ReportId, format, this.filters());
      this.toast.success(`${format === 'xlsx' ? 'Excel' : 'PDF'} report downloaded.`);
    } catch (e: any) {
      this.toast.error(e?.message || 'Export failed.');
    } finally {
      this.exporting.set(null);
    }
  }

  private async loadFilterOptions(): Promise<void> {
    try {
      const zones = await this.zoneService.getDropdown();
      this.zones.set((zones ?? []).map((z: any) => ({ id: z.id, name: z.name })).sort((a: Option, b: Option) => a.name.localeCompare(b.name)));
    } catch { /* optional filter */ }

    this.clusterService.getAll().subscribe({
      next: (res: any) => {
        const list = res?.data?.data ?? res?.data ?? [];
        // Bookings belong to leaf sub-clusters, so only those make sense as a filter.
        this.clusters.set(list
          .filter((c: any) => c.isActive !== false && c.clusterType === 2)
          .map((c: any) => ({ id: c.id, name: c.name }))
          .sort((a: Option, b: Option) => a.name.localeCompare(b.name)));
      },
      error: () => {},
    });

    try {
      const res: any = await firstValueFrom(
        this.http.post(`${this.appConfig.apiBaseUrl}/ServiceCategory/get-all`, { pageNumber: 1, pageSize: 1000 }),
      );
      const list = res?.data?.data ?? res?.data ?? [];
      this.categories.set(list.map((c: any) => ({ id: c.id, name: c.name })).sort((a: Option, b: Option) => a.name.localeCompare(b.name)));
    } catch { /* optional filter */ }
  }

  // =========================================================
  // URL state (shareable links)
  // =========================================================

  private readUrl(): void {
    const q = this.route.snapshot.queryParamMap;
    const tab = q.get('tab') as TabId | null;
    if (tab && this.tabs.some((t) => t.id === tab && !t.locked && !t.soon)) this.activeTab.set(tab);
    const from = this.parseDate(q.get('from'));
    const to = this.parseDate(q.get('to'));
    if (from && to && from <= to) {
      this.fromDate.set(from);
      this.toDate.set(to);
      this.preset.set((q.get('preset') as PresetId) || 'custom');
    }
    const g = q.get('g') as ReportGranularity | null;
    if (g && this.granularities.some((x) => x.id === g)) this.granularity.set(g);
    this.zoneIds.set(q.getAll('zone'));
    this.clusterId.set(q.get('cluster'));
    this.categoryId.set(q.get('category'));
  }

  private writeUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      replaceUrl: true,
      queryParams: {
        tab: this.activeTab(),
        preset: this.preset(),
        from: this.iso(this.fromDate()),
        to: this.iso(this.toDate()),
        g: this.granularity() === 'Auto' ? null : this.granularity(),
        zone: this.zoneIds().length ? this.zoneIds() : null,
        cluster: this.clusterId(),
        category: this.categoryId(),
      },
    });
  }

  // =========================================================
  // Formatting
  // =========================================================

  formatKpi(k: ReportKpi, value = k.value): string {
    switch (k.format) {
      case 'currency': return this.money(value);
      case 'percent': return `${this.num(value, 1)}%`;
      case 'minutes': return this.minutes(value);
      case 'hours': return value > 0 ? `${this.num(value, 1)} h` : '—';
      case 'rating': return value > 0 ? `${this.num(value, 2)} ★` : '—';
      default: return this.num(value, 1);
    }
  }

  deltaClass(k: ReportKpi): string {
    if (k.changePercent === null || k.changePercent === 0) return 'flat';
    const good = k.changePercent > 0 === k.higherIsBetter;
    return good ? 'up-good' : 'down-bad';
  }

  money(value: number): string {
    const abs = Math.abs(value);
    const sign = value < 0 ? '−' : '';
    if (abs >= 1e7) return `${sign}₹${this.num(abs / 1e7, 2)} Cr`;
    if (abs >= 1e5) return `${sign}₹${this.num(abs / 1e5, 2)} L`;
    return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: abs < 1000 ? 2 : 0 })}`;
  }

  private minutes(value: number): string {
    if (value <= 0) return '—';
    if (value < 60) return `${this.num(value, 0)} min`;
    const h = Math.floor(value / 60);
    const m = Math.round(value % 60);
    return m ? `${h}h ${m}m` : `${h}h`;
  }

  private num(value: number, digits: number): string {
    return value.toLocaleString('en-IN', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
  }

  pct(part: number, whole: number): number {
    return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;
  }

  /** Background for a cohort retention cell: stronger brand tint for higher retention. */
  cohortCell(value: number | null): Record<string, string> {
    if (value === null) return {};
    const alpha = 0.08 + (Math.min(100, value) / 100) * 0.72;
    return { background: `rgba(230, 0, 0, ${alpha.toFixed(2)})`, color: value >= 55 ? '#fff' : 'inherit' };
  }

  ageLabel(hours: number): string {
    if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
    if (hours < 48) return `${this.num(hours, 1)} h`;
    return `${this.num(hours / 24, 1)} d`;
  }

  maxRevenue(rows: { revenue: number }[]): number {
    return Math.max(1, ...rows.map((r) => r.revenue));
  }

  // =========================================================
  // Charts (ApexCharts options, theme-aware)
  // =========================================================

  private base(type: string, height = 300, extra: any = {}): any {
    const dark = this.isDark();
    return {
      chart: {
        type, height, fontFamily: 'inherit', toolbar: { show: false }, zoom: { enabled: false },
        background: 'transparent', foreColor: dark ? '#94a3b8' : '#64748b',
        animations: { enabled: true, speed: 350 }, ...extra,
      },
      theme: { mode: dark ? 'dark' : 'light' },
      grid: { borderColor: dark ? '#2f2f2f' : '#eef0f3', strokeDashArray: 4 },
      colors: PALETTE,
      dataLabels: { enabled: false },
      legend: { position: 'top', horizontalAlign: 'right', fontSize: '12px', markers: { size: 6 } },
      tooltip: { theme: dark ? 'dark' : 'light' },
    };
  }

  readonly overviewTrend = computed(() => {
    const r = this.overview();
    if (!r) return null;
    const o = this.base('line', 320);
    return {
      ...o,
      series: [
        { name: 'Revenue', type: 'area', data: r.trend.series[0]?.data ?? [] },
        { name: 'Bookings', type: 'column', data: r.trend.series[1]?.data ?? [] },
      ],
      stroke: { width: [2.5, 0], curve: 'smooth' },
      fill: { type: ['gradient', 'solid'], gradient: { opacityFrom: 0.35, opacityTo: 0.02 } },
      plotOptions: { bar: { columnWidth: '45%', borderRadius: 4 } },
      colors: ['#e60000', this.isDark() ? '#475569' : '#cbd5e1'],
      xaxis: { categories: r.trend.categories, tickAmount: 10, labels: { rotate: 0, hideOverlappingLabels: true } },
      yaxis: [
        { title: { text: 'Revenue' }, labels: { formatter: (v: number) => this.money(v) } },
        { opposite: true, title: { text: 'Bookings' }, labels: { formatter: (v: number) => Math.round(v).toString() } },
      ],
      tooltip: { ...o.tooltip, shared: true, intersect: false, y: { formatter: (v: number, { seriesIndex }: any) => (seriesIndex === 0 ? this.money(v) : `${v}`) } },
    };
  });

  readonly statusDonut = computed(() => {
    const r = this.overview();
    if (!r) return null;
    return this.donut(r.statusMix.map((s) => s.name), r.statusMix.map((s) => s.value), 'Bookings', (v) => `${v}`);
  });

  readonly revenueTrend = computed(() => {
    const r = this.revenue();
    if (!r) return null;
    const o = this.base('area', 320);
    return {
      ...o,
      series: r.trend.series.map((s) => ({ name: s.name, data: s.data })),
      colors: ['#e60000', '#f59e0b', '#0f766e'],
      stroke: { width: [2.5, 2, 2.5], curve: 'smooth', dashArray: [0, 4, 0] },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.28, opacityTo: 0.02 } },
      xaxis: { categories: r.trend.categories, tickAmount: 10, labels: { rotate: 0, hideOverlappingLabels: true } },
      yaxis: { labels: { formatter: (v: number) => this.money(v) } },
      tooltip: { ...o.tooltip, shared: true, intersect: false, y: { formatter: (v: number) => this.money(v) } },
    };
  });

  readonly revenueSplit = computed(() => {
    const r = this.revenue();
    if (!r) return null;
    return this.donut(r.split.map((s) => s.name), r.split.map((s) => s.value), 'Gross', (v) => this.money(v), ['#0f766e', '#e60000', '#f59e0b', '#94a3b8']);
  });

  readonly paymentMethodDonut = computed(() => {
    const r = this.revenue();
    if (!r) return null;
    return this.donut(r.byPaymentMethod.map((s) => s.name), r.byPaymentMethod.map((s) => s.value), 'Collected', (v) => this.money(v));
  });

  readonly categoryBars = computed(() => {
    const r = this.revenue();
    return r ? this.hbar(r.byCategory.map((s) => s.name), r.byCategory.map((s) => s.value), 'Revenue', (v) => this.money(v)) : null;
  });

  readonly zoneBars = computed(() => {
    const r = this.revenue();
    return r ? this.hbar(r.byZone.map((s) => s.name), r.byZone.map((s) => s.value), 'Revenue', (v) => this.money(v)) : null;
  });

  readonly bookingsTrend = computed(() => {
    const r = this.bookings();
    if (!r) return null;
    const o = this.base('line', 320);
    return {
      ...o,
      series: r.trend.series.map((s) => ({ name: s.name, data: s.data })),
      colors: [this.isDark() ? '#cbd5e1' : '#334155', '#16a34a', '#e60000'],
      stroke: { width: [2.5, 2.5, 2], curve: 'smooth', dashArray: [0, 0, 4] },
      markers: { size: 0, hover: { size: 5 } },
      xaxis: { categories: r.trend.categories, tickAmount: 10, labels: { rotate: 0, hideOverlappingLabels: true } },
      yaxis: { labels: { formatter: (v: number) => Math.round(v).toString() } },
      tooltip: { ...o.tooltip, shared: true, intersect: false },
    };
  });

  readonly reasonBars = computed(() => {
    const r = this.bookings();
    return r ? this.hbar(r.cancellationReasons.map((s) => s.name), r.cancellationReasons.map((s) => s.value), 'Cancellations', (v) => `${v}`, '#e60000') : null;
  });

  readonly heatmap = computed(() => {
    const r = this.bookings();
    if (!r) return null;
    const o = this.base('heatmap', 280);
    const hours = Array.from({ length: 24 }, (_, h) => (h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`));
    return {
      ...o,
      // Apex draws heatmap rows bottom-up; reverse so Monday is on top.
      series: [...r.heatmap].reverse().map((row) => ({ name: row.name, data: row.data.map((v, i) => ({ x: hours[i], y: v })) })),
      colors: ['#e60000'],
      plotOptions: { heatmap: { radius: 3, shadeIntensity: 0.6, enableShades: true,
        colorScale: { ranges: [{ from: 0, to: 0, color: this.isDark() ? '#262626' : '#f1f5f9', name: 'None' }] } } },
      stroke: { width: 2, colors: [this.isDark() ? '#212121' : '#ffffff'] },
      legend: { show: false },
      xaxis: { labels: { rotate: 0, hideOverlappingLabels: true } },
      tooltip: { ...o.tooltip, y: { formatter: (v: number) => `${v} bookings` } },
    };
  });

  // ---- Workers ----
  readonly offersTrend = computed(() => {
    const r = this.workersReport();
    if (!r) return null;
    const o = this.base('line', 300);
    return {
      ...o,
      series: r.offersTrend.series.map((s) => ({ name: s.name, data: s.data })),
      colors: [this.isDark() ? '#cbd5e1' : '#334155', '#16a34a', '#e60000'],
      stroke: { width: [2.5, 2.5, 2], curve: 'smooth', dashArray: [0, 0, 4] },
      xaxis: { categories: r.offersTrend.categories, tickAmount: 10, labels: { rotate: 0, hideOverlappingLabels: true } },
      yaxis: { labels: { formatter: (v: number) => Math.round(v).toString() } },
      tooltip: { ...o.tooltip, shared: true, intersect: false },
    };
  });

  readonly supplyDemand = computed(() => {
    const r = this.workersReport();
    return r ? this.groupedBars(r.supplyDemand, ['#e60000', '#334155', '#16a34a']) : null;
  });

  readonly offerOutcomeDonut = computed(() => {
    const r = this.workersReport();
    return r ? this.donut(r.offerOutcomes.map((s) => s.name), r.offerOutcomes.map((s) => s.value), 'Offers', (v) => `${v}`,
      ['#16a34a', '#e60000', '#f59e0b', '#94a3b8', '#7c3aed']) : null;
  });

  readonly onboardingDonut = computed(() => {
    const r = this.workersReport();
    return r ? this.donut(r.onboardingMix.map((s) => s.name), r.onboardingMix.map((s) => s.value), 'Workers', (v) => `${v}`) : null;
  });

  // ---- Customers ----
  readonly customerTrend = computed(() => {
    const r = this.customersReport();
    if (!r) return null;
    const o = this.base('bar', 300, { stacked: true });
    return {
      ...o,
      series: r.trend.series.map((s) => ({ name: s.name, data: s.data })),
      colors: ['#e60000', this.isDark() ? '#64748b' : '#94a3b8'],
      plotOptions: { bar: { columnWidth: '55%', borderRadius: 3 } },
      xaxis: { categories: r.trend.categories, tickAmount: 10, labels: { rotate: 0, hideOverlappingLabels: true } },
      yaxis: { labels: { formatter: (v: number) => Math.round(v).toString() } },
      tooltip: { ...o.tooltip, shared: true, intersect: false },
    };
  });

  readonly sourceDonut = computed(() => {
    const r = this.customersReport();
    return r ? this.donut(r.sources.map((s) => s.name), r.sources.map((s) => s.value), 'Bookings', (v) => `${v}`) : null;
  });

  readonly frequencyBars = computed(() => {
    const r = this.customersReport();
    if (!r) return null;
    const o = this.base('bar', 260);
    return {
      ...o,
      series: [{ name: 'Customers', data: r.frequency.map((s) => s.value) }],
      colors: ['#e60000'],
      plotOptions: { bar: { columnWidth: '50%', borderRadius: 4, distributed: false } },
      dataLabels: { enabled: true, style: { fontSize: '11px', fontWeight: 600 } },
      xaxis: { categories: r.frequency.map((s) => s.name) },
      yaxis: { labels: { formatter: (v: number) => Math.round(v).toString() } },
      legend: { show: false },
    };
  });

  // ---- Service zones ----
  readonly zoneCoverage = computed(() => {
    const r = this.zonesReport();
    return r ? this.groupedBars(r.coverage, ['#e60000', '#334155', '#16a34a']) : null;
  });

  readonly zoneRevenueBars = computed(() => {
    const r = this.zonesReport();
    return r ? this.hbar(r.revenueByZone.map((s) => s.name), r.revenueByZone.map((s) => s.value), 'Revenue', (v) => this.money(v)) : null;
  });

  readonly zoneUnfulfilledBars = computed(() => {
    const r = this.zonesReport();
    return r ? this.hbar(r.unfulfilledByZone.map((s) => s.name), r.unfulfilledByZone.map((s) => s.value), 'Unfulfilled', (v) => `${this.num(v, 1)}%`, '#f59e0b') : null;
  });

  // ---- Quality ----
  readonly ticketTrend = computed(() => {
    const r = this.qualityReport();
    if (!r) return null;
    const o = this.base('area', 300);
    return {
      ...o,
      series: r.trend.series.map((s) => ({ name: s.name, data: s.data })),
      colors: ['#e60000', '#16a34a'],
      stroke: { width: 2.5, curve: 'smooth' },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.25, opacityTo: 0.02 } },
      xaxis: { categories: r.trend.categories, tickAmount: 10, labels: { rotate: 0, hideOverlappingLabels: true } },
      yaxis: { labels: { formatter: (v: number) => Math.round(v).toString() } },
      tooltip: { ...o.tooltip, shared: true, intersect: false },
    };
  });

  readonly ticketCategoryDonut = computed(() => {
    const r = this.qualityReport();
    return r ? this.donut(r.byCategory.map((s) => s.name), r.byCategory.map((s) => s.value), 'Tickets', (v) => `${v}`) : null;
  });

  readonly priorityBars = computed(() => {
    const r = this.qualityReport();
    if (!r) return null;
    const o = this.base('bar', 240);
    return {
      ...o,
      series: [{ name: 'Tickets', data: r.byPriority.map((s) => s.value) }],
      colors: ['#94a3b8', '#2563eb', '#f59e0b', '#e60000'],
      plotOptions: { bar: { columnWidth: '50%', borderRadius: 4, distributed: true } },
      dataLabels: { enabled: true, style: { fontSize: '11px', fontWeight: 600 } },
      xaxis: { categories: r.byPriority.map((s) => s.name) },
      yaxis: { labels: { formatter: (v: number) => Math.round(v).toString() } },
      legend: { show: false },
    };
  });

  readonly ratingBars = computed(() => {
    const r = this.qualityReport();
    if (!r) return null;
    const o = this.hbar(r.ratingDistribution.map((s) => s.name), r.ratingDistribution.map((s) => s.value), 'Reviews', (v) => `${v}`);
    return {
      ...o,
      colors: ['#16a34a', '#65a30d', '#f59e0b', '#f97316', '#e60000'],
      plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '60%', distributed: true } },
    };
  });

  private groupedBars(chart: { categories: string[]; series: { name: string; data: number[] }[] }, colors: string[]): any {
    const o = this.base('bar', 320);
    return {
      ...o,
      series: chart.series.map((s) => ({ name: s.name, data: s.data })),
      colors,
      plotOptions: { bar: { columnWidth: '60%', borderRadius: 3 } },
      xaxis: { categories: chart.categories, labels: { rotate: -30, trim: true, hideOverlappingLabels: false } },
      yaxis: { labels: { formatter: (v: number) => Math.round(v).toString() } },
      tooltip: { ...o.tooltip, shared: true, intersect: false },
    };
  }

  private donut(labels: string[], values: number[], totalLabel: string, fmt: (v: number) => string, colors = PALETTE): any {
    const o = this.base('donut', 290);
    return {
      ...o,
      series: values,
      labels,
      colors,
      stroke: { width: 2, colors: [this.isDark() ? '#212121' : '#ffffff'] },
      legend: { position: 'bottom', fontSize: '12px' },
      plotOptions: { pie: { donut: { size: '68%', labels: { show: true,
        total: { show: true, label: totalLabel, formatter: (w: any) => fmt(w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0)) },
        value: { formatter: (v: string) => fmt(Number(v)) } } } } },
      tooltip: { ...o.tooltip, y: { formatter: (v: number) => fmt(v) } },
    };
  }

  private hbar(labels: string[], values: number[], name: string, fmt: (v: number) => string, color = '#e60000'): any {
    const o = this.base('bar', Math.max(180, labels.length * 38 + 60));
    return {
      ...o,
      series: [{ name, data: values }],
      colors: [color],
      plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '60%', distributed: false } },
      dataLabels: { enabled: true, formatter: (v: number) => fmt(v), style: { fontSize: '11px', fontWeight: 600 }, offsetX: 4 },
      xaxis: { categories: labels, labels: { formatter: (v: string) => fmt(Number(v)) } },
      yaxis: { labels: { maxWidth: 160 } },
      legend: { show: false },
      tooltip: { ...o.tooltip, y: { formatter: (v: number) => fmt(v) } },
    };
  }

  // =========================================================
  // Helpers
  // =========================================================

  private watchTheme(): void {
    const observer = new MutationObserver(() => this.isDark.set(document.documentElement.classList.contains('dark')));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  private today(): Date {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  private daysAgo(n: number): Date {
    const d = this.today();
    d.setDate(d.getDate() - n);
    return d;
  }

  private iso(d: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  private parseDate(value: string | null): Date | null {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
}
