import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { MatCardModule } from '@angular/material/card';
import { AiAnalyticsService } from '../../services/ai-analytics.service';

@Component({
  selector: 'app-revenue-finance',
  standalone: true,
  imports: [CommonModule, PageHeader, StatCard, DataTable, MatCardModule],
  templateUrl: './revenue-finance.component.html',
  styleUrls: ['./revenue-finance.component.scss']
})
export class RevenueFinanceComponent implements OnInit {
  private aiService = inject(AiAnalyticsService);
  
  title = 'revenue finance';
  statCards = signal<any[]>([]);
  tableData = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  columns: TableColumn[] = [
    { columnDef: 'id', header: 'ID', cell: (r: any) => r.id },
    { columnDef: 'name', header: 'Name', cell: (r: any) => r.name },
    { columnDef: 'status', header: 'Status', cell: (r: any) => r.status },
    { columnDef: 'date', header: 'Date', cell: (r: any) => new Date(r.date).toLocaleDateString() },
    { columnDef: 'value', header: 'Value', cell: (r: any) => r.value }
  ];

  ngOnInit() {
    this.aiService.getStats(this.title).subscribe(stats => {
      this.statCards.set(stats);
      this.isLoading.set(false);
    });

    this.aiService.getTableData(this.title).subscribe(data => {
      this.tableData.set(data);
    });
  }
}
