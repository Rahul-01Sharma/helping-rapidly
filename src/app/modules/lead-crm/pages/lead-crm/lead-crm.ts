import { Component, signal, inject, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { LeadService } from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';

@Component({
  selector: 'app-lead-crm',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatButtonModule, PageHeader, SearchBar, DataTable, StatCard],
  templateUrl: './lead-crm.html',
  styleUrl: './lead-crm.scss',
})
export class LeadCrm implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private leadService = inject(LeadService);
  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  statCards = [
    { title: 'Total Leads', value: 0, icon: 'leads', change: 22.1, color: 'leads' as const },
    { title: 'Qualified', value: 0, icon: 'verified', change: 18.5, color: 'workers' as const },
    { title: 'Won', value: 0, icon: 'emoji_events', change: 12.3, color: 'bookings' as const },
    { title: 'Conversion Rate', value: 'N/A' as any, icon: 'trending_up', change: 5.2, color: 'revenue' as const },
  ];
  columns: TableColumn[] = [
    { columnDef: 'id', header: 'Lead ID', cell: (r: any) => r.id?.substring(0, 8) || '' },
    { columnDef: 'name', header: 'Name', cell: (r: any) => r.name || r.fullName || 'N/A' },
    { columnDef: 'phone', header: 'Phone', cell: (r: any) => r.phone || r.phoneNumber || 'N/A' },
    { columnDef: 'source', header: 'Source', cell: (r: any) => r.source || r.leadSource || 'N/A' },
    { columnDef: 'service', header: 'Interested In', cell: (r: any) => r.serviceName || r.interestedService || 'N/A' },
    { columnDef: 'location', header: 'Location', cell: (r: any) => r.location || r.city || 'N/A' },
    { columnDef: 'value', header: 'Est. Value', cell: (r: any) => r.estimatedValue ? 'Rs ' + r.estimatedValue.toLocaleString() : 'N/A' },
    { columnDef: 'status', header: 'Status', cell: (r: any) => r.status || r.leadStatus || 'N/A' },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void { this.loadData(); }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    const query = QueryBuilder.create().withPage(pageNumber, pageSize)
        .withSort(this.sortColumn(), this.sortDirection() as any).withSearch(search).build();
    await this.leadService.loadAll(query);
    this.data.set(this.leadService.items() as any[]);
    this.totalCount.set(this.leadService.totalCount());
    this.statCards[0].value = this.leadService.totalCount();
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
