import { FilterPanel, FilterConfig } from '../../../../shared/components/filter-panel/filter-panel';
import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { sortRows, toSortField } from '../../../../shared/utils/table-sort.util';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { ChatbotSessionDetailsDialog } from '../../dialogs/chatbot-session-details-dialog';
import { AiChatbotApiService } from '../../../../services/api-services';

@Component({
  selector: 'app-ai-chatbot',
  standalone: true,
  imports: [FilterPanel,
    MatCardModule, MatButtonModule, MatDialogModule,
    PageHeader, SearchBar, DataTable, StatCard
  ],
  templateUrl: './ai-chatbot.html',
  styleUrl: './ai-chatbot.scss',
})
export class AiChatbot implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  readonly filterConfig: FilterConfig[] = [
    { key: 'status', label: 'Status', type: 'select', multiple: false, options: [
      { value: 5, label: 'New' },
      { value: 1, label: 'Active' },
      { value: 6, label: 'In Progress' },
      { value: 7, label: 'Waiting for Customer' },
      { value: 3, label: 'Escalated' },
      { value: 2, label: 'Resolved' },
      { value: 4, label: 'Abandoned' },
      { value: 8, label: 'Closed' },
    ] },
  ];
  readonly activeFilters = signal<Record<string, any>>({});
  readonly hasExternalFilters = computed(() => (this.searchQuery() || '') !== '');

  onFilterApply(filters: Record<string, any>): void {
    const status = filters['status'];
    const hasStatus = status !== undefined && status !== null && status !== '';
    this.activeFilters.set(hasStatus ? { status } : {});
    this.appliedFilters = hasStatus ? { status } : {};
    this.pageNumber.set(1);
    this.loadData(1, this.pageSize(), this.searchQuery());
  }

  onFilterReset(): void { this.onFilterApply({}); }

  private dialog = inject(MatDialog);
  private api = inject(AiChatbotApiService);

  searchQuery = signal('');
  isLoading = signal(false);
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  appliedFilters: any = {};

  statCards = [
    { title: 'Conversations', value: 0, icon: 'forum', change: 0, color: 'bookings' as const },
    { title: 'Auto-Resolved', value: 0, icon: 'smart_toy', change: 0, color: 'workers' as const },
    { title: 'Escalated', value: 0, icon: 'person', change: 0, color: 'complaints' as const },
    { title: 'Satisfaction', value: 'N/A' as any, icon: 'thumb_up', change: 0, color: 'revenue' as const },
  ];

  columns: TableColumn[] = [
    { columnDef: 'id', header: 'Session', cell: (r: any) => r.id?.substring(0, 8) || '' },
    { columnDef: 'user', header: 'User', cell: (r: any) => (r.customerFirstName || r.customerLastName) ? ((r.customerFirstName || '') + ' ' + (r.customerLastName || '')).trim() : 'N/A' },
    { columnDef: 'topic', header: 'Topic', cell: (r: any) => this.getStateString(r.currentState) },
    { columnDef: 'rating', header: 'Rating', sortField: 'rating', sortValue: (r: any) => r.rating, cell: (r: any) => r.rating ? r.rating + '/5' : 'N/A' },
    { columnDef: 'created', header: 'Date', sortField: 'createdAt', sortValue: (r: any) => (r.createdAt ? new Date(r.createdAt).getTime() : null), cell: (r: any) => r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'N/A' },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => this.getStatusBadge(r.status) },
  ];

  data = signal<any[]>([]);

  ngOnInit(): void { this.loadData(); }

  getStateString(state: number): string {
    switch (state) {
      case 0: return 'Start';
      case 1: return 'Main Menu';
      case 2: return 'Select Booking';
      case 3: return 'Report Damage';
      case 4: return 'Payment Issue';
      case 5: return 'Report Misconduct';
      case 6: return 'Cancel Booking';
      case 10: return 'Resolution';
      case 11: return 'Feedback';
      case 15: return 'Voice Assistant';
      default: return 'In Progress';
    }
  }

  getResolutionString(status: number): string {
    switch(status) {
      case 2: return 'Auto-Resolved';
      case 3: return 'Escalated to Agent';
      case 4: return 'User Abandoned';
      default: return 'Pending';
    }
  }

  getStatusBadge(status: number): { text: string; type: string } {
    switch (status) {
      case 1: return { text: 'Active', type: 'bg-blue-100 text-blue-800' };
      case 2: return { text: 'Resolved', type: 'bg-green-100 text-green-800' };
      case 3: return { text: 'Escalated', type: 'bg-red-100 text-red-800' };
      case 4: return { text: 'Abandoned', type: 'bg-gray-100 text-gray-800' };
      default: return { text: 'Unknown', type: 'bg-gray-100 text-gray-800' };
    }
  }

  async loadData(pageNumber = 1, pageSize = 10, search = ''): Promise<void> {
    this.isLoading.set(true);
    try {
      // Load Stats
      const stats = await this.api.getStats();
      if (stats) {
        this.statCards[0].value = stats.totalConversations ?? 0;
        this.statCards[1].value = stats.autoResolvedCount ?? 0;
        this.statCards[2].value = stats.escalatedCount ?? 0;
        this.statCards[3].value = stats.averageRating ? stats.averageRating + '/5' : 'N/A';
      }

      // Load Sessions
      const query: any = {
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
      };
      if (this.searchQuery()) {
        query.searchTerm = this.searchQuery();
      }
      if (this.sortColumn() && this.sortDirection()) {
        query.sortColumn = toSortField(this.columns, this.sortColumn());
        query.sortOrder = this.sortDirection();
      }
      if (this.appliedFilters.status !== undefined && this.appliedFilters.status !== '') {
        query.status = this.appliedFilters.status;
      }
      
      const res = await this.api.getSessions(query);
      this.data.set(sortRows(res?.data || [], this.columns, this.sortColumn(), this.sortDirection()));
      this.totalCount.set(res?.totalCount || 0);
    } catch (error) {
      console.error('Failed to load chatbot data', error);
      this.data.set([]);
      this.totalCount.set(0);
    } finally {
      this.isLoading.set(false);
    }
  }

  onSearch(q: string) { this.searchQuery.set(q); this.pageNumber.set(1); this.loadData(1, this.pageSize(), q); }
  onPageChange(event: PageEvent): void { this.pageSize.set(event.pageSize); this.pageNumber.set(event.pageIndex + 1); this.loadData(event.pageIndex + 1, event.pageSize, this.searchQuery()); }
  onAdd() { }
    onView(row: any) {
    this.dialog.open(ChatbotSessionDetailsDialog, {
      width: '900px',
      maxWidth: '95vw',
      data: { sessionId: row.id, isViewMode: true }
    });
  }

  onEdit(row: any) {
    const dialogRef = this.dialog.open(ChatbotSessionDetailsDialog, {
      width: '600px',
      maxWidth: '95vw',
      data: { sessionId: row.id, isViewMode: false }
    });
    dialogRef.afterClosed().subscribe((res) => {
      if (res) {
        this.loadData();
      }
    });
  }
  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort.
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    this.pageNumber.set(1);
    this.loadData();
  }
}