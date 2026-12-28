import { ToastService } from '../../../../services/toast.service';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { Component, input, signal, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { ServiceContentService } from '../../../../services/service-content.service';
import { ServiceContentDialog, SERVICE_CONTENT_TYPES, toContentTypeName } from '../../dialogs/service-content-dialog/service-content-dialog';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-service-content-tab',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTable],
  template: `
    <div class="tab-header">
      <h3 class="tab-title">Content & Media</h3>
      <button mat-raised-button color="primary" (click)="onAddContent()">
        <mat-icon>add</mat-icon> Add Content
      </button>
    </div>

    <app-data-table 
      [data]="data()" 
      [columns]="columns"
      [totalItems]="data().length"
      [isLoading]="isLoading()"
      [actions]="['edit', 'delete']"
      (editItem)="onEditContent($event)"
      (deleteItem)="onDeleteContent($event)">
    </app-data-table>
  `,
  styles: [`
    .tab-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .tab-title {
      font-size: 1.1rem;
      font-weight: 600;
      margin: 0;
    }
  `]
})
export class ServiceContentTabComponent implements OnInit {
  private toast = inject(ToastService);
  serviceId = input.required<string>();
  private contentService = inject(ServiceContentService);
  private dialog = inject(MatDialog);

  isLoading = signal(false);
  data = signal<any[]>([]);

  columns: TableColumn[] = [
    { columnDef: 'order', header: 'Order', cell: (r: any) => r.displayOrder?.toString() || '0' },
    { columnDef: 'type', header: 'Type', cell: (r: any) => SERVICE_CONTENT_TYPES.find(t => t.value === toContentTypeName(r.contentType))?.label || r.contentType },
    { columnDef: 'title', header: 'Title', cell: (r: any) => r.title },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive') },
  ];

  ngOnInit(): void {
    this.loadContent();
  }

  loadContent(): void {
    this.isLoading.set(true);
    this.contentService.getAll(100, 1, { serviceId: this.serviceId() }).subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.data.set(res.data.data || res.data);
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load content', err);
        this.isLoading.set(false);
      }
    });
  }

  onAddContent(): void {
    const dialogRef = this.dialog.open(ServiceContentDialog, {
      width: '600px',
      data: { serviceId: this.serviceId() }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.contentService.create(result).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadContent(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onEditContent(row: any): void {
    const dialogRef = this.dialog.open(ServiceContentDialog, {
      width: '600px',
      data: { serviceId: this.serviceId(), content: row }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.contentService.update(row.id, result).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadContent(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onDeleteContent(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Record',
        message: `Delete this content?`,
        itemName: ``
      }
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
      this.contentService.delete(row.id).subscribe(() => { this.loadContent(); this.toast.success('Record deleted successfully.'); });
    }
    });
  }
}
