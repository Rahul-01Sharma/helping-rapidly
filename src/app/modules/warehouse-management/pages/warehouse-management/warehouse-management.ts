import { Component, signal, inject, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { WarehouseService } from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-warehouse-management',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatButtonModule, PageHeader, SearchBar, DataTable, StatCard],
  templateUrl: './warehouse-management.html',
  styleUrl: './warehouse-management.scss',
})
export class WarehouseManagement implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private warehouseService = inject(WarehouseService);
  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  statCards = [
    { title: 'Warehouses', value: 0, icon: 'warehouse', change: 0, color: 'revenue' as const },
    { title: 'Total SKUs', value: 0, icon: 'inventory', change: 12.5, color: 'bookings' as const },
    { title: 'Utilization', value: 'N/A' as any, icon: 'pie_chart', change: 5.3, color: 'workers' as const },
    { title: 'Low Stock Alerts', value: 0, icon: 'warning', change: -8.2, color: 'complaints' as const },
  ];
  columns: TableColumn[] = [
    { columnDef: 'id', header: 'Code', cell: (r: any) => r.code || r.id?.substring(0, 8) || '' },
    { columnDef: 'name', header: 'Warehouse', cell: (r: any) => r.name || 'N/A' },
    { columnDef: 'location', header: 'Location', cell: (r: any) => r.location || r.address || 'N/A' },
    { columnDef: 'capacity', header: 'Capacity', cell: (r: any) => r.capacity ? r.capacity + ' sqft' : 'N/A' },
    { columnDef: 'utilization', header: 'Utilization', cell: (r: any) => r.utilization ? r.utilization + '%' : 'N/A' },
    { columnDef: 'skus', header: 'SKUs', cell: (r: any) => r.skuCount ?? r.skus ?? 'N/A' },
    { columnDef: 'manager', header: 'Manager', cell: (r: any) => r.managerName || r.manager || 'N/A' },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.isActive !== false ? 'Active' : 'Inactive') },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void { this.loadData(); }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    const query = QueryBuilder.create().withPage(pageNumber, pageSize)
        .withSort(this.sortColumn(), this.sortDirection() as any).withSearch(search).build();
    await this.warehouseService.loadAll(query);
    this.data.set(this.warehouseService.items() as any[]);
    this.totalCount.set(this.warehouseService.totalCount());
    this.statCards[0].value = this.warehouseService.totalCount();
    this.isLoading.set(false);
  }

  onSearch(q: string) { this.searchQuery.set(q); this.pageNumber.set(1); this.loadData(1, this.pageSize(), q); }
  onPageChange(event: PageEvent): void { this.pageSize.set(event.pageSize); this.pageNumber.set(event.pageIndex + 1); this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery()); }
  onView(i: any) { console.log('View:', i); }
  onEdit(i: any) { console.log('Edit:', i); }
  onDelete(i: any) { console.log('Delete:', i); }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.active);
    this.sortDirection.set(event.direction);
    if ((this as any).pageNumber) (this as any).pageNumber.set(1);
    this.loadData();
  }

}
