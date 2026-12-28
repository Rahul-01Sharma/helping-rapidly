import { Component, OnInit, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { DatePipe } from '@angular/common';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { NotificationApiService } from '../../../../services/api-services';
import { sortRows } from '../../../../shared/utils/table-sort.util';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatButtonModule, PageHeader, DataTable],
  templateUrl: './notifications.html',
  styleUrl: './notifications.scss',
})
export class NotificationsPage implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private api = inject(NotificationApiService);
  
  isLoading = signal(false);
  data = signal<any[]>([]);

  columns: TableColumn[] = [
    { columnDef: 'type', header: 'Type', cell: (r: any) => r.notificationType || 'System' },
    { columnDef: 'title', header: 'Title', cell: (r: any) => r.title || '' },
    { columnDef: 'message', header: 'Message', cell: (r: any) => r.body || '' },
    { columnDef: 'date', header: 'Date', sortValue: (r: any) => (r.createdOn ? new Date(r.createdOn).getTime() : null), cell: (r: any) => r.createdOn ? new Date(r.createdOn).toLocaleString() : '' }
  ];

  ngOnInit() {
    this.loadData();
  }

  async loadData() {
    this.isLoading.set(true);
    await this.api.loadAll({});
    this.applySort();
    this.isLoading.set(false);
  }

  private applySort(): void {
    this.data.set(sortRows(this.api.items() as any[], this.columns, this.sortColumn(), this.sortDirection()));
  }

  onDelete(row: any) {
    this.api.delete(row.id).then(() => this.loadData());
  }

  onSortChange(event: { active: string; direction: string }) {
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    this.applySort();
  }

}

