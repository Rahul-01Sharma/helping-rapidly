import { Component, signal, inject, OnInit , computed} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatTreeModule, MatTreeNestedDataSource } from '@angular/material/tree';
import { NestedTreeControl } from '@angular/cdk/tree';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import {
  OrganizationApiService,
  OrganizationFilter,
  ServiceZoneApiService,
} from '../../../../services/api-services';
import { ToastService } from '../../../../services/toast.service';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { PageEvent } from '@angular/material/paginator';
import { OrgDialog, OrgDialogData } from '../../dialogs/org-dialog/org-dialog';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { ServiceZoneService } from '../../../../services/service-zone.service';
import { ViewDialog } from '../../../../shared/dialogs/view-dialog/view-dialog';

const ORG_TYPE_LABELS: Record<number, string> = {
  0: 'Headquarter',
  1: 'Cluster',
  2: 'Sub-cluster',
};

@Component({
  selector: 'app-organization-page',
  standalone: true,
  imports: [
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatTreeModule,
    MatChipsModule,
    FilterPanel,
    PageHeader,
    SearchBar,
    DataTable,
    StatCard,
  ],
  templateUrl: './organization.html',
  styleUrl: './organization.scss',
})
export class OrganizationPage implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private orgService = inject(OrganizationApiService);
  private zoneService = inject(ServiceZoneService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);

  searchQuery = signal('');
  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== '' || (this.activeCard() || '') !== ''; });

  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);
  activeFilter = signal<string | null>(null);
  activeTab = signal<'tree' | 'list'>('tree');
  serviceZones = signal<any[]>([]);
  parentOrganizations = signal<any[]>([]);

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  // Filter Dropdowns
  parentOrgs = signal<any[]>([]);

  // Filter State
  selectedOrgType = signal<number | string>('');
  selectedStatus = signal<string>('');
  selectedParentOrgId = signal<string>('');
  selectedZoneId = signal<string>('');
  fromDate = signal<string>('');
  toDate = signal<string>('');

  activeCard = signal<string | null>(null);

  statCards = [
    { title: 'Total Clusters', value: 0, icon: 'hub', change: 0, color: 'revenue' as const },
    { title: 'Active', value: 0, icon: 'check_circle', change: 0, color: 'workers' as const },
    {
      title: 'Headquarters',
      value: 0,
      icon: 'corporate_fare',
      change: 0,
      color: 'bookings' as const,
    },
    { title: 'With Zone', value: 0, icon: 'map', change: 0, color: 'complaints' as const },
  ];

  filterConfig: FilterConfig[] = [
    {
      key: 'clusterType',
      label: 'Cluster Type',
      type: 'select', multiple: true,
      options: [
        { label: 'Headquarter', value: 0 },
        { label: 'Cluster', value: 1 },
        { label: 'Sub-cluster', value: 2 },
      ],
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
      key: 'parentClusterId',
      label: 'Parent Cluster',
      type: 'select',
      options: [],
    },

    {
      key: 'serviceZoneId',
      label: 'Service Zone',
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
  ];

  columns: TableColumn[] = [
    { columnDef: 'name', header: 'Name', cell: (r: any) => r.name || 'N/A' },
    {
      columnDef: 'clusterType',
      header: 'Type',
      cell: (r: any) => ORG_TYPE_LABELS[r.clusterType] || `Type ${r.clusterType}`,
    },
    {
      columnDef: 'parentName',
      header: 'Parent',
      cell: (r: any) =>
        r.parentClusterName || r.parentCluster?.name || r.parentClusterId || '—',
    },
    {
      columnDef: 'zoneName',
      header: 'Service Zones',
      cell: (r: any) => this.getServiceZoneNames(r),
    },
    {
      columnDef: 'childCount',
      header: 'Children',
      cell: (r: any) => r.childCount ?? r.children?.length ?? 0,
    },
    {
      columnDef: 'isActive',
      header: 'Status',
      cell: (r: any) => (r.isActive ? 'Active' : 'Inactive'),
    },
  ];

  data = signal<any[]>([]);
  treeData = signal<any[]>([]);

  treeControl = new NestedTreeControl<any>((node) => node.children);
  dataSource = new MatTreeNestedDataSource<any>();

  hasChild = (_: number, node: any) =>
    !!node.children && node.children.length > 0;

  ngOnInit(): void {
    this.loadServiceZones();
    this.loadData();
    this.loadParentOrganizations().then(() => this.loadData());
    this.loadTree();
    this.loadFilterOptions();
  }

  async loadFilterOptions(): Promise<void> {
    try {
      this.zoneService.getDropdown().subscribe((res: any) => {
        if (res.succeeded && res.data) {
          this.serviceZones.set(res.data);
        } else if (Array.isArray(res)) {
          this.serviceZones.set(res);
        }
      });

      // We can extract parent orgs from tree or a full load
      // Using treeData flat map as a simple local option for dropdown
      const tree = await this.orgService.getTree();
      if (tree) {
        const flatList: any[] = [];
        const flatten = (nodes: any[]) => {
          for (const n of nodes) {
            flatList.push(n);
            if (n.children && n.children.length > 0) {
              flatten(n.children);
            }
          }
        };
        flatten(Array.isArray(tree) ? tree : [tree]);
        this.parentOrgs.set(flatList);
      }
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }

  private getExportFilters(): OrganizationFilter {
    const panelFilters = this.activeFilters();
    return {
      stringSearch: this.searchQuery(),
      isActive: this.activeFilter() === 'Active' ? true : panelFilters['isActive'] ?? undefined,
      name: panelFilters['name'] ?? undefined,
      clusterType: this.activeFilter() === 'Headquarters' ? 0 : panelFilters['clusterType'] ?? undefined,
      parentClusterId: panelFilters['parentClusterId'] ?? undefined,
      serviceZoneId: panelFilters['serviceZoneId'] ?? undefined,
      fromDate: panelFilters['fromDate'] ?? undefined,
      toDate: panelFilters['toDate'] ?? undefined,
    };
  }

  onExportExcel(): void {
    this.isExportingExcel.set(true);
    this.orgService.exportExcel(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingExcel),
    });
  }

  onExportPdf(): void {
    this.isExportingPdf.set(true);
    this.orgService.exportPdf(this.getExportFilters()).subscribe({
      next: () => {
        this.isExportingPdf.set(false);
        this.toast.success('PDF exported successfully.');
      },
      error: (err) => this.handleExportError(err, this.isExportingPdf),
    });
  }

  private handleExportError(err: any, loadingSignal: ReturnType<typeof signal<boolean>>): void {
    loadingSignal.set(false);
    if (err.error instanceof Blob && err.error.type === 'application/json') {
      err.error.text().then((text: string) => {
        try {
          const parsed = JSON.parse(text);
          this.toast.error(parsed.messages?.join(', ') || 'Export failed.');
        } catch {
          this.toast.error('Export failed.');
        }
      });
    } else {
      this.toast.error(err.message || 'Export failed.');
    }
  }

  async loadData(pageNumber = this.pageNumber(), pageSize = this.pageSize(), search = this.searchQuery()): Promise<void> {
    this.isLoading.set(true);

    const query: any = {
      ...this.getExportFilters(),
      pageNumber,
      pageSize,
      stringSearch: search,
    };

    try {
      await this.orgService.loadAll(query);
      this.data.set(this.orgService.items() as any[]);
      this.totalCount.set(this.orgService.totalCount());
      this.updateStats();
    } catch (e) {
      console.error('Error loading data', e);
      this.toast.error('Failed to load clusters.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async loadTree(): Promise<void> {
    try {
      const tree = await this.orgService.getTree();
      const roots = tree ? (Array.isArray(tree) ? tree : [tree]) : [];
      this.treeData.set(this.normalizeTreeNodes(roots));
      this.dataSource.data = this.treeData();
    } catch {
      this.treeData.set([]);
    }
  }

  // The API returns child nodes under `childCluster`; the tree control reads `children`.
  private normalizeTreeNodes(nodes: any[]): any[] {
    return (nodes || []).map((node) => ({
      ...node,
      children: this.normalizeTreeNodes(node.childCluster ?? node.children ?? []),
    }));
  }

  // NestedTreeControl.expandAll()/collapseAll() rely on treeControl.dataNodes, which
  // isn't populated for this nested-tree setup — walk our own treeData signal instead.
  expandAllNodes(): void {
    this.forEachParentNode(this.treeData(), (node) => this.treeControl.expand(node));
  }

  collapseAllNodes(): void {
    this.forEachParentNode(this.treeData(), (node) => this.treeControl.collapse(node));
  }

  private forEachParentNode(nodes: any[], action: (node: any) => void): void {
    for (const node of nodes) {
      if (node.children?.length) {
        action(node);
        this.forEachParentNode(node.children, action);
      }
    }
  }

  getClusterIcon(type: number): string {
    switch (type) {
      case 0:
        return 'corporate_fare';
      case 1:
        return 'hub';
      case 2:
        return 'location_city';
      default:
        return 'apartment';
    }
  }

  updateStats(): void {
    const items = this.data();
    this.statCards[0].value = this.totalCount();
    this.statCards[1].value = items.filter((o: any) => o.isActive).length;
    this.statCards[2].value = items.filter((o: any) => o.clusterType === 0).length;
    this.statCards[3].value = items.filter((o: any) => this.getServiceZoneIds(o).length > 0).length;
  }

  onSearch(q: string): void {
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), q);
  }

  onStatCardClick(title: string): void {
    const next = this.activeFilter() === title ? null : title;
    this.activeFilter.set(next);
    this.pageNumber.set(1);
    this.loadData();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery());
  }

  async loadParentOrganizations(): Promise<void> {
    try {
      // Fetch all organizations (large page size so it's effectively "all")
      const query = QueryBuilder.create().withPage(1, 1000)
        .withSort(this.sortColumn(), this.sortDirection() as any).build();
      const res: any = await this.orgService.loadAll(query);

      const list = this.orgService.items() as any[];
      this.parentOrganizations.set(list);

      const parentOptions = list.map((o: any) => ({ label: o.name, value: o.id }));

      const config = [...this.filterConfig];
      const parentFilter = config.find((c) => c.key === 'parentClusterId');
      if (parentFilter) parentFilter.options = parentOptions;
      this.filterConfig = config;

      this.updateStats();
    } catch (err) {
      console.error('Failed to load parent organizations:', err);
    }
  }

  loadServiceZones(): void {
    this.zoneService.getDropdown().subscribe({
      next: (res: any) => {
        if (res.succeeded && res.data) {
          this.serviceZones.set(res.data);
        } else if (Array.isArray(res)) {
          this.serviceZones.set(res);
        }

        // Update filter config locations
        const locOptions = this.serviceZones().map((z) => ({ label: z.name, value: z.id }));
        const config = [...this.filterConfig];
        const locFilter = config.find((c) => c.key === 'serviceZoneId');
        if (locFilter) locFilter.options = locOptions;
        this.filterConfig = config;
        this.loadData();
      },
      error: (err: any) => {
        console.error('Failed to load service zones:', err);
        this.loadData();
      },
    });
  }

  onAddNew(): void {
    this.openOrgDialog(null);
  }

  onEdit(i: any): void {
    this.openOrgDialog(i);
  }

  onView(i: any): void {
    const parentId = i.parentClusterId;
    this.dialog.open(ViewDialog, {
      width: '650px',
      maxWidth: '95vw',
      data: {
        title: 'Cluster Details',
        icon: 'apartment',
        fields: [
          { label: 'Cluster name', key: 'name' },
          { label: 'Cluster type', key: 'type' },
          { label: 'Parent cluster', key: 'parent' },
          { label: 'Service zone', key: 'zone' },
          { label: 'Status', key: 'status' },
        ],
        values: {
          name: i.name || 'Unnamed unit',
          type: this.getOrgTypeLabel(i.clusterType),
          parent: i.parentClusterName || i.parentCluster?.name
            || this.parentOrganizations().find(org => org.id === parentId)?.name
            || this.parentOrgs().find(org => org.id === parentId)?.name
            || (parentId ? 'Name unavailable' : 'None (Top level)'),
          zone: this.getServiceZoneNames(i),
          status: i.isActive ? 'Active' : 'Inactive',
        },
      },
    });
  }

  private getServiceZoneIds(organization: any): string[] {
    if (Array.isArray(organization.serviceZoneIds)) return organization.serviceZoneIds;
    if (Array.isArray(organization.serviceZones)) {
      return organization.serviceZones
        .map((zone: any) => zone.id || zone.serviceZoneId)
        .filter(Boolean);
    }
    return organization.serviceZoneId ? [organization.serviceZoneId] : [];
  }

  private getServiceZoneNames(organization: any): string {
    if (Array.isArray(organization.serviceZoneNames) && organization.serviceZoneNames.length) {
      return organization.serviceZoneNames.join(', ');
    }
    if (Array.isArray(organization.serviceZones) && organization.serviceZones.length) {
      return organization.serviceZones.map((zone: any) => zone.name || zone.serviceZoneName).filter(Boolean).join(', ');
    }
    const names = this.getServiceZoneIds(organization)
      .map((id) => this.serviceZones().find((zone) => zone.id === id)?.name)
      .filter(Boolean);
    return names.length ? names.join(', ') : 'No assigned zones';
  }

  async onDelete(i: any): Promise<void> {
    if (confirm(`Deactivate cluster "${i.name}"?`)) {
      try {
        const { serviceZoneId, serviceZone, serviceZones, ...organization } = i;
        await this.orgService.update(i.id, {
          ...organization,
          id: i.id,
          serviceZoneIds: this.getServiceZoneIds(i),
          isActive: false,
        });
        this.toast.success('Cluster deactivated');
        this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
        this.loadTree();
      } catch (e: any) {
        this.toast.error(e.message || 'Failed to deactivate cluster. Transfer or deactivate its active service zones first.');
      }
    }
  }

  onApplyFilters(filters: Record<string, any>): void {
    this.activeFilters.set(filters);
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  onResetFilters(): void {
    this.activeFilters.set({});
    this.activeFilter.set(null);
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  openOrgDialog(org: any): void {
    const dialogRef = this.dialog.open(OrgDialog, {
      width: '650px',
      data: { org, organizations: this.parentOrgs().length ? this.parentOrgs() : this.parentOrganizations() } as OrgDialogData,
    });
    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          if (org) {
            await this.orgService.update(org.id, { ...result, id: org.id });
            this.toast.success('Cluster updated');
          } else {
            await this.orgService.create(result);
            this.toast.success('Cluster created');
          }
          this.loadData(this.pageNumber(), this.pageSize(), this.searchQuery());
          this.loadTree();
          // Refresh Parent Cluster options so the next dialog (e.g. adding a child
          // under the cluster just created) doesn't open with a stale, pre-creation list.
          this.loadFilterOptions();
        } catch (e: any) {
          this.toast.error(e.message || 'Failed');
        }
      }
    });
  }

  switchTab(tab: 'tree' | 'list'): void {
    this.activeTab.set(tab);
  }

  getOrgTypeLabel(type: number): string {
    return ORG_TYPE_LABELS[type] || `Type ${type}`;
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
