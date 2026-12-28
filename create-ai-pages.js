const fs = require('fs');
const path = require('path');

const modulePath = path.join(__dirname, 'src', 'app', 'modules', 'ai-analytics');
const pagesPath = path.join(modulePath, 'pages');
const servicePath = path.join(modulePath, 'services');

if (!fs.existsSync(pagesPath)) fs.mkdirSync(pagesPath, { recursive: true });
if (!fs.existsSync(servicePath)) fs.mkdirSync(servicePath, { recursive: true });

const pages = [
  { name: 'overview', className: 'OverviewComponent', folder: 'overview' },
  { name: 'revenue-finance', className: 'RevenueFinanceComponent', folder: 'revenue-finance' },
  { name: 'bookings', className: 'BookingsComponent', folder: 'bookings' },
  { name: 'workers', className: 'WorkersComponent', folder: 'workers' },
  { name: 'customers', className: 'CustomersComponent', folder: 'customers' },
  { name: 'services-zones', className: 'ServicesZonesComponent', folder: 'services-zones' },
  { name: 'ai-insights', className: 'AiInsightsComponent', folder: 'ai-insights' },
  { name: 'forecasts', className: 'ForecastsComponent', folder: 'forecasts' }
];

const serviceContent = `import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AiAnalyticsService {
  getStats(page: string): Observable<any> {
    return of([
      { title: 'Total Metric 1', value: 1234, icon: 'trending_up', change: 12, color: 'revenue' },
      { title: 'Total Metric 2', value: 5678, icon: 'analytics', change: -5, color: 'bookings' },
      { title: 'Active Status', value: 89, icon: 'check_circle', change: 2, color: 'workers' },
      { title: 'Pending Actions', value: 12, icon: 'warning', change: 0, color: 'complaints' }
    ]).pipe(delay(500));
  }

  getTableData(page: string): Observable<any[]> {
    return of([
      { id: '1', name: 'Item 1', status: 'Active', date: new Date().toISOString(), value: 100 },
      { id: '2', name: 'Item 2', status: 'Pending', date: new Date().toISOString(), value: 200 },
      { id: '3', name: 'Item 3', status: 'Completed', date: new Date().toISOString(), value: 300 }
    ]).pipe(delay(500));
  }
}
`;

fs.writeFileSync(path.join(servicePath, 'ai-analytics.service.ts'), serviceContent);

pages.forEach(p => {
  const compFolder = path.join(pagesPath, p.folder);
  if (!fs.existsSync(compFolder)) fs.mkdirSync(compFolder, { recursive: true });

  const tsContent = `import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { MatCardModule } from '@angular/material/card';
import { AiAnalyticsService } from '../../services/ai-analytics.service';

@Component({
  selector: 'app-` + p.name + `',
  standalone: true,
  imports: [CommonModule, PageHeader, StatCard, DataTable, MatCardModule],
  templateUrl: './` + p.name + `.component.html',
  styleUrls: ['./` + p.name + `.component.scss']
})
export class ` + p.className + ` implements OnInit {
  private aiService = inject(AiAnalyticsService);
  
  title = '` + p.name.replace(/-/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase()) + `';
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
`;

  const htmlContent = `<app-page-header 
  [title]="title" 
  [breadcrumbs]="[{label: 'AI Analyst', url: '/ai-analytics'}, {label: title, url: ''}]">
</app-page-header>

<div class="p-6">
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
    @for (stat of statCards(); track stat.title) {
      <app-stat-card
        [title]="stat.title"
        [value]="stat.value"
        [icon]="stat.icon"
        [change]="stat.change"
        [color]="stat.color">
      </app-stat-card>
    }
  </div>

  <mat-card class="mb-6 p-4">
    <mat-card-header>
      <mat-card-title>{{ title }} Chart</mat-card-title>
    </mat-card-header>
    <mat-card-content class="h-64 flex items-center justify-center bg-gray-50 border border-dashed border-gray-300 mt-4">
      <p class="text-gray-500">Chart Placeholder</p>
    </mat-card-content>
  </mat-card>

  <app-data-table
    [data]="tableData()"
    [columns]="columns"
    [totalCount]="tableData().length"
    [isLoading]="isLoading()"
    [pageSize]="10"
    [pageIndex]="0"
    [showActions]="false">
  </app-data-table>
</div>
`;

  const scssContent = `:host { display: block; }`;

  fs.writeFileSync(path.join(compFolder, p.name + '.component.ts'), tsContent);
  fs.writeFileSync(path.join(compFolder, p.name + '.component.html'), htmlContent);
  fs.writeFileSync(path.join(compFolder, p.name + '.component.scss'), scssContent);
});

const routesContent = `import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: 'ai-analyst',
    children: [
      { path: 'overview', loadComponent: () => import('./pages/overview/overview.component').then(m => m.OverviewComponent) },
      { path: 'revenue-finance', loadComponent: () => import('./pages/revenue-finance/revenue-finance.component').then(m => m.RevenueFinanceComponent) },
      { path: 'bookings', loadComponent: () => import('./pages/bookings/bookings.component').then(m => m.BookingsComponent) },
      { path: 'workers', loadComponent: () => import('./pages/workers/workers.component').then(m => m.WorkersComponent) },
      { path: 'customers', loadComponent: () => import('./pages/customers/customers.component').then(m => m.CustomersComponent) },
      { path: 'services-zones', loadComponent: () => import('./pages/services-zones/services-zones.component').then(m => m.ServicesZonesComponent) },
      { path: 'ai-insights', loadComponent: () => import('./pages/ai-insights/ai-insights.component').then(m => m.AiInsightsComponent) },
      { path: 'forecasts', loadComponent: () => import('./pages/forecasts/forecasts.component').then(m => m.ForecastsComponent) },
      { path: '', redirectTo: 'overview', pathMatch: 'full' }
    ]
  },
  {
    path: '',
    redirectTo: 'ai-analyst/overview',
    pathMatch: 'full'
  }
];

export default routes;
`;

fs.writeFileSync(path.join(modulePath, 'routes.ts'), routesContent);

console.log('All files created successfully');
