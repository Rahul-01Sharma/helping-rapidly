const fs = require('fs');

const tsPath = 'src/app/modules/dashboard/pages/dashboard/dashboard.ts';
let ts = fs.readFileSync(tsPath, 'utf8');

if (!ts.includes('selectedDateRange')) {
    let classStart = ts.indexOf('export class Dashboard');
    let classBodyStart = ts.indexOf('{', classStart);
    let injection = `
  selectedDateRange = signal('Last 30 days');
  isExporting = signal(false);
  private toast = inject(ToastService);

  setDateRange(range: string) {
    this.selectedDateRange.set(range);
    // In a real app, this would trigger a data reload with the specific date range
    this.toast.success('Date range updated to ' + range);
  }

  exportDashboard() {
    this.isExporting.set(true);
    // Simulate an API call
    setTimeout(() => {
      this.isExporting.set(false);
      this.toast.success('Dashboard report exported successfully');
    }, 1500);
  }
`;
    ts = ts.slice(0, classBodyStart + 1) + injection + ts.slice(classBodyStart + 1);
}

if (!ts.includes('MatMenuModule')) {
    ts = ts.replace(/import \{ MatIconModule \} from '@angular\/material\/icon';/, "import { MatIconModule } from '@angular/material/icon';\nimport { MatMenuModule } from '@angular/material/menu';\nimport { MatProgressSpinnerModule } from '@angular/material/progress-spinner';\nimport { ToastService } from '../../../../services/toast.service';");
    ts = ts.replace(/MatIconModule,/, "MatIconModule, MatMenuModule, MatProgressSpinnerModule,");
}

fs.writeFileSync(tsPath, ts);

const htmlPath = 'src/app/modules/dashboard/pages/dashboard/dashboard.html';
let html = fs.readFileSync(htmlPath, 'utf8');

let newButtons = `
      <button mat-button class="meta-filter-btn" [matMenuTriggerFor]="dateMenu">
        <mat-icon>calendar_today</mat-icon>
        {{ selectedDateRange() }}
        <mat-icon class="dropdown-icon">arrow_drop_down</mat-icon>
      </button>
      <mat-menu #dateMenu="matMenu" class="meta-date-menu">
        <button mat-menu-item (click)="setDateRange('Today')">Today</button>
        <button mat-menu-item (click)="setDateRange('Yesterday')">Yesterday</button>
        <button mat-menu-item (click)="setDateRange('Last 7 days')">Last 7 days</button>
        <button mat-menu-item (click)="setDateRange('Last 30 days')">Last 30 days</button>
        <button mat-menu-item (click)="setDateRange('This Month')">This Month</button>
        <button mat-menu-item (click)="setDateRange('Last Month')">Last Month</button>
        <mat-divider></mat-divider>
        <button mat-menu-item (click)="setDateRange('Custom')">Custom Range...</button>
      </mat-menu>
      
      <button mat-button class="meta-export-btn" (click)="exportDashboard()" [disabled]="isExporting()">
        @if (!isExporting()) {
          <mat-icon>download</mat-icon> Export report
        } @else {
          <mat-spinner diameter="18" style="margin-right: 8px;"></mat-spinner> Exporting...
        }
      </button>
`;

html = html.replace(/<button mat-button class="meta-filter-btn">[\s\S]*?<\/button>\s*<button mat-button class="meta-export-btn">[\s\S]*?<\/button>/, newButtons);
fs.writeFileSync(htmlPath, html);
console.log('Dashboard updated with Meta Ads filter and Export functionality.');
