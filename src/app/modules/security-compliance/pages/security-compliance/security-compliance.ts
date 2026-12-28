import { matchesStatus } from '../../../../shared/utils/status-filter.util';
import { Component, signal, inject, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { sortRows } from '../../../../shared/utils/table-sort.util';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { AuditService } from '../../../../services/audit.service';
import { ToastService } from '../../../../services/toast.service';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { SecurityEventDialog } from '../../dialogs/security-event-dialog';

@Component({
  selector: 'app-security-compliance',
  standalone: true,
  imports: [
    MatCardModule, MatIconModule, MatButtonModule, MatDialogModule,
    FilterPanel,
    PageHeader, SearchBar, DataTable, StatCard
  ],
  templateUrl: './security-compliance.html',
  styleUrl: './security-compliance.scss',
})
export class SecurityCompliance implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private auditService = inject(AuditService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);

  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  readonly filterConfig: FilterConfig[] = [
    {
      key: 'type', label: 'Event Type', type: 'select', multiple: true,
      options: ['Login', 'Failed Login', 'Create', 'Update', 'Delete', 'Export']
        .map(value => ({ label: value, value })),
    },
    {
      key: 'severity', label: 'Severity', type: 'select', multiple: true,
      options: ['Info', 'Warning', 'Critical'].map(value => ({ label: value, value })),
    },
  ];
  
  appliedFilters: any = {};

  statCards = [
    { title: 'Audit Events', value: 0, icon: 'policy', change: 0, color: 'bookings' as const },
    { title: 'Security Alerts', value: 0, icon: 'shield', change: 0, color: 'complaints' as const },
    { title: 'Compliance Score', value: '100%', icon: 'verified', change: 0, color: 'workers' as const },
    { title: 'Failed Logins', value: 0, icon: 'block', change: 0, color: 'revenue' as const },
  ];

  columns: TableColumn[] = [
    { columnDef: 'id', header: 'Event ID', cell: (r: any) => r.id || r.entityId || 'N/A' },
    { columnDef: 'type', header: 'Event Type', cell: (r: any) => r.type || r.action || 'N/A' },
    { columnDef: 'user', header: 'User', cell: (r: any) => r.user || r.userName || 'System' },
    { columnDef: 'description', header: 'Description', cell: (r: any) => r.description || r.entityType || 'N/A' },
    { columnDef: 'ip', header: 'IP Address', cell: (r: any) => r.ip || r.ipAddress || 'N/A' },
    { columnDef: 'timestamp', header: 'Timestamp', cell: (r: any) => {
        if (!r.timestamp) return 'N/A';
        const d = new Date(r.timestamp);
        return d.toLocaleDateString() + ' ' + d.toLocaleTimeString();
      } 
    },
    { columnDef: 'severity', header: 'Severity', cell: (r: any) => r.severity || 'Info' },
  ];

  data = signal<any[]>([]);
  rawData: any[] = [];

  ngOnInit(): void {
    this.loadData();
  }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    try {
    
    // Use the mock local seed data
    this.rawData = this.auditService.getLocalItems();
    
    // Calculate stat cards from raw data
    this.statCards[0].value = this.rawData.length;
    this.statCards[1].value = this.rawData.filter(e => e.severity === 'Warning' || e.severity === 'Critical').length;
    
    const fails = this.rawData.filter(e => e.type === 'Failed Login').length;
    this.statCards[3].value = fails;
    
    // simple compliance score calculation: 100 - (2 * critical alerts) - (1 * warning alerts)
    let score = 100 - 
      (this.rawData.filter(e => e.severity === 'Critical').length * 2) - 
      (this.rawData.filter(e => e.severity === 'Warning').length * 1);
    this.statCards[2].value = Math.max(score, 0) + '%';

    this.applyLocalFilters();
    } catch (error) {
      console.error('Failed to load audit events', error);
      this.toast.error('Failed to load audit events. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }

  applyLocalFilters(): void {
    let items = [...this.rawData];
    const f = this.appliedFilters;
    const search = this.searchQuery().toLowerCase();
    
    if (search) {
      items = items.filter(i =>
        (i.id || '').toLowerCase().includes(search) ||
        (i.user || '').toLowerCase().includes(search) ||
        (i.description || '').toLowerCase().includes(search)
      );
    }
    
    if (f.type) items = items.filter(i => matchesStatus(i.type, f.type));
    if (f.severity) items = items.filter(i => matchesStatus(i.severity, f.severity));

    // sort newest first
    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Header sort wins; otherwise keep the default newest-first order above.
    items = sortRows(items, this.columns, this.sortColumn(), this.sortDirection());

    this.totalCount.set(items.length);
    const startIdx = (this.pageNumber() - 1) * this.pageSize();
    this.data.set(items.slice(startIdx, startIdx + this.pageSize()));
  }

  applyFilters(filters: Record<string, any>): void {
    this.appliedFilters = { ...filters };
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  resetFilters(): void {
    this.appliedFilters = {};
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  onSearch(q: string) {
    this.searchQuery.set(q);
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.applyLocalFilters();
  }

  onAdd() {
    const dialogRef = this.dialog.open(SecurityEventDialog, { width: '600px', data: {} });
    dialogRef.afterClosed().subscribe(result => {
      if (result?.action === 'save') {
        const newItem = { 
          ...result.data, 
          id: 'EVT-' + String(this.rawData.length + 1).padStart(3, '0'),
          timestamp: new Date().toISOString()
        };
        this.saveEvents([...this.rawData, newItem], 'Audit event created successfully.', 'create');
      }
    });
  }

  onEdit(item: any) {
    const dialogRef = this.dialog.open(SecurityEventDialog, { width: '600px', data: { event: item } });
    dialogRef.afterClosed().subscribe(result => {
      if (result?.action === 'save') {
        const idx = this.rawData.findIndex(i => i.id === item.id);
        if (idx > -1) {
          const items = [...this.rawData];
          items[idx] = { ...items[idx], ...result.data };
          this.saveEvents(items, 'Audit event updated successfully.', 'update');
        } else {
          this.toast.error('This audit event could not be found. Please refresh and try again.');
        }
      }
    });
  }

  onView(item: any) {
    this.dialog.open(SecurityEventDialog, { width: '600px', data: { event: item, isViewMode: true } });
  }

  onDelete(item: any) {
    const idx = this.rawData.findIndex(i => i.id === item.id);
    if (idx > -1) {
      this.saveEvents(this.rawData.filter((_, index) => index !== idx), 'Audit event deleted successfully.', 'delete');
    } else {
      this.toast.error('This audit event could not be found. Please refresh and try again.');
    }
  }

  private saveEvents(items: any[], successMessage: string, action: string): void {
    try {
      localStorage.setItem('audit_db', JSON.stringify(items));
    } catch (error) {
      console.error(`Failed to ${action} audit event`, error);
      this.toast.error(`Failed to ${action} audit event. Please try again.`);
      return;
    }
    this.toast.success(successMessage);
    this.loadData();
  }

  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort.
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    this.pageNumber.set(1);
    this.applyLocalFilters();
  }

}
