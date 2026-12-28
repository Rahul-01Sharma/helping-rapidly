import { Component, signal, inject, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { ServiceZoneApiService } from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { ServiceZoneMapComponent, ServiceZone } from '../../../../shared/components/service-zone-map/service-zone-map';

@Component({
  selector: 'app-location-management',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatButtonModule, PageHeader, SearchBar, DataTable, StatCard, ServiceZoneMapComponent],
  templateUrl: './location-management.html',
  styleUrl: './location-management.scss',
})
export class LocationManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private locationService = inject(ServiceZoneApiService);
  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  statCards = [
    { title: 'States', value: 0, icon: 'map', change: 0, color: 'revenue' as const },
    { title: 'Districts', value: 0, icon: 'place', change: 5, color: 'bookings' as const },
    { title: 'Cities', value: 0, icon: 'location_city', change: 8.5, color: 'customers' as const },
    { title: 'Active Zones', value: 0, icon: 'my_location', change: 12, color: 'workers' as const },
  ];
  columns: TableColumn[] = [
    { columnDef: 'name', header: 'Location Name', cell: (r: any) => r.name },
    { columnDef: 'type', header: 'Type', cell: (r: any) => r.type || r.locationType || 'N/A' },
    { columnDef: 'parent', header: 'Parent', cell: (r: any) => r.parentName || r.parent || 'N/A' },
    { columnDef: 'state', header: 'State', cell: (r: any) => r.state || r.stateName || 'N/A' },
    { columnDef: 'workers', header: 'Workers', cell: (r: any) => r.workerCount ?? r.workers ?? 'N/A' },
    { columnDef: 'customers', header: 'Customers', cell: (r: any) => r.customerCount ?? r.customers ?? 'N/A' },
    { columnDef: 'status', header: 'Status', cell: (r: any) => r.isActive !== false ? 'Active' : 'Inactive' },
  ];

  data = signal<any[]>([]);
  serviceZones = signal<ServiceZone[]>([]);

  ngOnInit(): void { this.loadData(); }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    const query = QueryBuilder.create().withPage(pageNumber, pageSize)
        .withSort(this.sortColumn(), this.sortDirection() as any).withSearch(search).build();
    await this.locationService.loadAll(query);
    this.data.set(this.locationService.items() as any[]);
    this.totalCount.set(this.locationService.totalCount());
    this.isLoading.set(false);
  }

  onSearch(q: string) { this.searchQuery.set(q); this.pageNumber.set(1); this.loadData(1, this.pageSize(), q); }
  onPageChange(event: PageEvent): void { this.pageSize.set(event.pageSize); this.pageNumber.set(event.pageIndex + 1); this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery()); }
  onView(i: any) { console.log('View:', i); }
  onEdit(i: any) { console.log('Edit:', i); }
  onDelete(i: any) { console.log('Delete:', i); }

  onZonesChanged(zones: ServiceZone[]): void {
    this.serviceZones.set(zones);
    console.log('Zones updated:', zones);
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
