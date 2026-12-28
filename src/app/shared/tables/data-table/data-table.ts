import { Component, input, output, signal, computed } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule, SortDirection } from '@angular/material/sort';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PageEvent } from '@angular/material/paginator';
import { StatusBadge } from '../../components/status-badge/status-badge';

export interface TableColumn {
  columnDef: string;
  header: string;
  cell: (row: any) => any;
  sortable?: boolean;
  width?: string;
  isHtml?: boolean;
  isImage?: boolean;
  isEmail?: boolean;
  isBadge?: boolean;
  tooltip?: (row: any) => string;
  /** Backend field name to sort by when it differs from columnDef (used for server-side sorting). */
  sortField?: string;
  /** Raw value used for sorting (numbers/dates) when the displayed text isn't sortable as-is. */
  sortValue?: (row: any) => any;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatIconModule,
    MatButtonModule,
    MatCheckboxModule,
    MatMenuModule,
    MatTooltipModule,
    StatusBadge,
  ],
  templateUrl: './data-table.html',
  styleUrl: './data-table.scss',
})
export class DataTable {
  columns = input.required<TableColumn[]>();
  data = input.required<any[]>();
  totalItems = input<number>(0);
  pageSize = input<number>(10);
  pageIndex = input<number>(0);
  pageSizeOptions = input<number[]>([5, 10, 25, 50]);
  isLoading = input<boolean>(false);
  showCheckbox = input<boolean>(false);
  showActions = input<boolean>(true);
  actions = input<string[]>(['view', 'edit', 'delete']);
  actionVisible = input<(action: string, row: any) => boolean>(() => true);
  serverSide = input<boolean>(true);
  sortActive = input<string>('');
  sortDirection = input<SortDirection>('');

  rowClick = output<any>();
  viewItem = output<any>();
  editItem = output<any>();
  deleteItem = output<any>();
  customAction = output<{ action: string; row: any }>();
  pageChange = output<PageEvent>();
  sortChange = output<{ active: string; direction: string }>();
  selectionChange = output<any[]>();

  displayedColumns = computed(() => {
    const cols = this.columns().map((c) => c.columnDef);
    if (this.showCheckbox()) cols.unshift('select');
    if (this.showActions()) cols.push('actions');
    return cols;
  });

  selected = signal<Set<string>>(new Set());

  toggleRow(row: any): void {
    const id = row.id;
    this.selected.update((set) => {
      const newSet = new Set(set);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  }

  isAllSelected(): boolean {
    return this.data().length > 0 && this.selected().size === this.data().length;
  }

  toggleAll(): void {
    if (this.isAllSelected()) {
      this.selected.set(new Set());
    } else {
      this.selected.set(new Set(this.data().map((r) => r.id)));
    }
  }

  exportCSV(): void {
    const headers = this.columns()
      .map((c) => c.header)
      .join(',');
    const rows = this.data()
      .map((row) =>
        this.columns()
          .map((c) => `"${c.isBadge ? c.cell(row)?.text ?? '' : c.cell(row)}"`)
          .join(','),
      )
      .join('\n');
    const csv = headers + '\n' + rows;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'export.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  onAction(action: string, row: any): void {
    if (!this.actionVisible()(action, row)) return;
    switch (action) {
      case 'view':
        this.viewItem.emit(row);
        break;
      case 'edit':
        this.editItem.emit(row);
        break;
      case 'delete':
        this.deleteItem.emit(row);
        break;
      default:
        this.customAction.emit({ action, row });
        break;
    }
  }

  getActionIcon(action: string): string {
    const icons: Record<string, string> = {
      view: 'visibility',
      edit: 'edit',
      delete: 'delete',
      approve: 'check_circle',
      reject: 'cancel',
      export: 'download',
      activate: 'toggle_on',
      deactivate: 'toggle_off',
      refund: 'currency_exchange',
      retry: 'replay',
      toggle_status: 'swap_horiz',
    };
    return icons[action] || 'more_horiz';
  }

  getActionLabel(action: string): string {

    const labels: Record<string, string> = {
      view: 'View',
      edit: 'Edit',
      delete: 'Delete',
      approve: 'Approve',
      reject: 'Reject',
      export: 'Export',
      activate: 'Activate',
      deactivate: 'Deactivate',
      refund: 'Refund',
      retry: 'Retry',
      toggle_status: 'Toggle Status',
    };
    return labels[action] || action;
  }
}

