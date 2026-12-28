import { Component, signal, inject, OnInit , computed} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { ToastService } from '../../../../services/toast.service';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatOptionModule } from '@angular/material/core';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { ServiceZoneApiService, ServiceZoneFilters } from '../../../../services/api-services';
import { PricingDialog, PricingDialogData } from '../../dialogs/pricing-dialog/pricing-dialog';
import { SERVICE_ZONE_TYPE_LABELS, ServiceZoneType } from '../../../../models/service-zone.model';
import { FilterConfig, FilterPanel } from '../../../../shared/components/filter-panel/filter-panel';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';
import { ServiceZoneTree } from '../../components/service-zone-tree/service-zone-tree';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-service-zone-page',
  standalone: true,
  imports: [
    MultiselectTools,
    ServiceZoneTree,
    CommonModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatSelectModule,
    MatFormFieldModule,
    MatOptionModule,
    PageHeader,
    SearchBar,
    DataTable,
    StatCard,
    FilterPanel,
  ],
  templateUrl: './service-zone.html',
  styleUrl: './service-zone.scss',
})
export class ServiceZonePage implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private zoneService = inject(ServiceZoneApiService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  private router = inject(Router);

  searchQuery = signal('');
  isLoading = signal(false);
  isCardLoading = signal(false);
  activeCard = signal<string>('');
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);
  activeTab = signal<'zones' | 'tree' | 'pricing'>('zones');
  data = signal<any[]>([]);

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  dropdownZones = signal<any[]>([]);
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  activeFilter = signal<string | null>(null);

  zoneTypes = Object.entries(SERVICE_ZONE_TYPE_LABELS).map(([value, label]) => ({
    value: Number(value),
    label,
  }));

  statCards = [
    { title: 'Total Zones', value: 0, icon: 'map', change: 0, color: 'revenue' as const },
    { title: 'Serviceable', value: 0, icon: 'check_circle', change: 0, color: 'workers' as const },
    { title: 'Active', value: 0, icon: 'toggle_on', change: 0, color: 'bookings' as const },
    {
      title: 'Pricing Rules',
      value: 0,
      icon: 'attach_money',
      change: 0,
      color: 'complaints' as const,
    },
  ];

  // Make filterConfig a signal so we can populate parent-zone options after the dropdown loads
  filterConfig = signal<FilterConfig[]>([
    {
      key: 'zoneType',
      label: 'Zone Type',
      type: 'select', multiple: true,
      options: this.zoneTypes.map((t) => ({ label: t.label, value: t.value })),
    },
    {
      key: 'isActive',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Active', value: true },
        { label: 'Inactive', value: false },
      ],
    },
    {
      key: 'isServiceable',
      label: 'Is Serviceable',
      type: 'select',
      options: [
        { label: 'Yes', value: true },
        { label: 'No', value: false },
      ],
    },
    {
      key: 'parentServiceZoneId',
      label: 'Parent Zone',
      type: 'select',
      options: [],
    },
    {
      key: 'fromDate',
      label: 'From Date',
      type: 'date',
    },
    {
      key: 'toDate',
      label: 'To Date',
      type: 'date',
    },
  ]);

  onApplyFilters(filters: Record<string, any>): void {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  private buildFilters(): ServiceZoneFilters {
    const f = this.activeFilters();
    return {
      stringSearch: this.searchQuery() || undefined,
      zoneType: f['zoneType'] ?? undefined,
      parentServiceZoneId: f['parentServiceZoneId'] ?? undefined,
      isActive: f['isActive'] ?? undefined,
      isServiceable: f['isServiceable'] ?? undefined,
      fromDate: f['fromDate'] ?? undefined,
      toDate: f['toDate'] ?? undefined,
    };
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.zoneService.exportExcel(this.buildFilters()).subscribe({
      next: () => this.isExportingExcel.set(false),
      error: (err) => {
        console.error('Excel export failed:', err);
        this.isExportingExcel.set(false);
      },
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.zoneService.exportPdf(this.buildFilters()).subscribe({
      next: () => this.isExportingPdf.set(false),
      error: (err) => {
        console.error('PDF export failed:', err);
        this.isExportingPdf.set(false);
      },
    });
  }

  onResetFilters(): void {
    this.activeFilters.set({});
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  zoneColumns: TableColumn[] = [
    { columnDef: 'name', header: 'Zone Name', cell: (r: any) => r.name || 'N/A' },
    { columnDef: 'code', header: 'Code', cell: (r: any) => r.code || '—' },
    {
      columnDef: 'parentName',
      header: 'Parent Zone',
      cell: (r: any) => r.parentServiceZoneName || '—',
    },
    {
      columnDef: 'zoneType',
      header: 'Zone Type',
      cell: (r: any) =>
        SERVICE_ZONE_TYPE_LABELS[r.zoneType as ServiceZoneType] || `Type ${r.zoneType}`,
    },
    {
      columnDef: 'owningCluster',
      header: 'Owning Cluster',
      cell: (r: any) => r.owningClusterName || r.owningCluster?.name || 'Unassigned',
    },
    {
      columnDef: 'isServiceable',
      header: 'Is Serviceable',
      cell: (r: any) => (r.isServiceable ? 'Yes' : 'No'),
    },
    {
      columnDef: 'isActive',
      header: 'Status',
      isBadge: true,
      cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive'),
    },
    {
      columnDef: 'polygonPoints',
      header: 'Polygon Points',
      cell: (r: any) => (r.coordinates ? r.coordinates.length : 0),
    },
    {
      columnDef: 'createdOn',
      header: 'Created Date',
      cell: (r: any) => (r.createdOn ? new Date(r.createdOn).toLocaleDateString() : 'N/A'),
    },
  ];

  ngOnInit(): void {
    this.loadData();
    this.loadDropdownZones();
  }

  async loadDropdownZones(): Promise<void> {
    try {
      const list = await this.zoneService.getDropdown();
      this.dropdownZones.set(list || []);

      this.filterConfig.update((cfg) =>
        cfg.map((f) =>
          f.key === 'parentServiceZoneId'
            ? { ...f, options: (list || []).map((z: any) => ({ label: z.name, value: z.id })) }
            : f,
        ),
      );
    } catch (e) {
      console.error('Error loading dropdown zones:', e);
    }
  }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    const filters = this.activeFilters();
    const stat = this.activeFilter();

    const query: any = {
      pageNumber,
      pageSize,
      stringSearch: search,
      zoneType: filters['zoneType'] ?? null,
      isActive: filters['isActive'] ?? null,
      isServiceable: filters['isServiceable'] ?? null,
      parentServiceZoneId: filters['parentServiceZoneId'] ?? null,
      fromDate: filters['fromDate'] ?? null,
      toDate: filters['toDate'] ?? null,
    };
      if (this.sortColumn()) {
        query.sortColumn = this.sortColumn();
        query.sortOrder = this.sortDirection();
      }

    if (stat === 'Serviceable') {
      query.isServiceable = true;
    } else if (stat === 'Active') {
      query.isActive = true;
    }
    await this.zoneService.loadAll(query);
    let items = this.zoneService.items() as any[];

    if (this.activeCard()) {
      if (this.activeCard() === 'Serviceable') {
        items = items.filter((z: any) => z.isServiceable);
      } else if (this.activeCard() === 'Active') {
        items = items.filter((z: any) => z.isActive);
      }
    }

    this.data.set(items);
    this.totalCount.set(this.activeCard() ? items.length : this.zoneService.totalCount());
    this.updateStats(this.zoneService.items() as any[], this.zoneService.totalCount());
    this.isLoading.set(false);
    this.isCardLoading.set(false);
  }

  updateStats(items: any[], totalCount: number): void {
    this.statCards[0].value = totalCount;
    this.statCards[1].value = items.filter((z: any) => z.isServiceable).length;
    this.statCards[2].value = items.filter((z: any) => z.isActive).length;
  }

  onSearch(q: string): void {
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), q);
  }

  async onStatCardClick(title: string): Promise<void> {
    
    if (this.activeCard() === title) {
      this.activeCard.set('');
    } else {
      this.activeCard.set(title);
    }
    if (this.pageNumber) this.pageNumber.set(1);
    this.isCardLoading.set(true);
    try {
      await Promise.all([
        this.loadData(),
        new Promise(r => setTimeout(r, 400))
      ]);
    } finally {
      this.isCardLoading.set(false);
    }
  }

  resetStatFilter(): void {
    this.activeCard.set('');
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery());
  }

  // Filter handlers

  onAddNew(): void {
    this.router.navigate(['/service-zones/create']);
  }

  onView(row: any): void {
    this.router.navigate(['/service-zones/edit', row.id], { queryParams: { readonly: 'true' } });
  }

  onEdit(row: any): void {
    this.router.navigate(['/service-zones/edit', row.id]);
  }

  async onDelete(row: any): Promise<void> {
    if (
      confirm(
        `Are you sure you want to permanently delete the zone "${row.name}" and all of its polygon coordinate data?`,
      )
    ) {
      this.isLoading.set(true);
      try {
        await this.zoneService.delete(row.id);
        this.toast.success('Zone deleted successfully');
        this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
        this.loadDropdownZones();
      } catch (e: any) {
        this.toast.error(e.message || 'Failed to delete zone');
      } finally {
        this.isLoading.set(false);
      }
    }
  }

  async onCustomAction(event: { action: string; row: any }): Promise<void> {
    const { action, row } = event;
    this.isLoading.set(true);
    try {
      if (action === 'activate') {
        await this.zoneService.activate(row.id);
        this.toast.success('Zone activated successfully');
      } else if (action === 'deactivate') {
        await this.zoneService.deactivate(row.id);
        this.toast.success('Zone deactivated successfully');
      }
      this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
    } catch (e: any) {
      this.toast.error(e.message || 'Action failed');
    } finally {
      this.isLoading.set(false);
    }
  }

  openPricingDialog(zone?: any): void {
    const dialogRef = this.dialog.open(PricingDialog, {
      width: '650px',
      // All active zones, not just the table's current page; fall back to the page if the dropdown hasn't loaded.
      data: {
        zoneId: zone?.id,
        zones: this.dropdownZones().length ? this.dropdownZones() : this.data(),
      } as PricingDialogData,
    });
    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        this.toast.success('Pricing saved');
        this.toast.success(result.message || 'Pricing saved');
      }
    });
  }

  switchTab(tab: 'zones' | 'tree' | 'pricing'): void {
    this.activeTab.set(tab);
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

}
