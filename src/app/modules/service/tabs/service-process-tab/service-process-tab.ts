import { ToastService } from '../../../../services/toast.service';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { Component, input, signal, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { ServiceProcessService } from '../../../../services/service-process.service';
import { ServiceProcessDialog } from '../../dialogs/service-process-dialog/service-process-dialog';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-service-process-tab',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTable],
  template: `
    <div class="tab-header">
      <h3 class="tab-title">Service Process Steps</h3>
      <button mat-raised-button color="primary" (click)="onAddProcess()">
        <mat-icon>add</mat-icon> Add Step
      </button>
    </div>

    <app-data-table 
      [data]="data()" 
      [columns]="columns"
      [totalItems]="data().length"
      [isLoading]="isLoading()"
      [actions]="['edit', 'delete']"
      (editItem)="onEditProcess($event)"
      (deleteItem)="onDeleteProcess($event)">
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
export class ServiceProcessTabComponent implements OnInit {
  private toast = inject(ToastService);
  serviceId = input.required<string>();
  private processService = inject(ServiceProcessService);
  private dialog = inject(MatDialog);

  isLoading = signal(false);
  data = signal<any[]>([]);

  columns: TableColumn[] = [
    { columnDef: 'order', header: 'Step', cell: (r: any) => (r.stepNumber ?? r.displayOrder ?? 0).toString() },
    { columnDef: 'title', header: 'Title', cell: (r: any) => r.title },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive') },
  ];

  ngOnInit(): void {
    this.loadProcess();
  }

  loadProcess(): void {
    this.isLoading.set(true);
    this.processService.getAll(100, 1, { serviceId: this.serviceId() }).subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.data.set(res.data.data || res.data);
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load process steps', err);
        this.isLoading.set(false);
      }
    });
  }

  onAddProcess(): void {
    const dialogRef = this.dialog.open(ServiceProcessDialog, {
      width: '600px',
      data: { serviceId: this.serviceId() }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        const payload = {
          ...result,
          stepNumber: result.displayOrder
        };
        this.processService.create(payload).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadProcess(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onEditProcess(row: any): void {
    const dialogRef = this.dialog.open(ServiceProcessDialog, {
      width: '600px',
      data: { serviceId: this.serviceId(), process: row }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        const payload = {
          ...result,
          id: row.id,
          stepNumber: result.displayOrder
        };
        this.processService.update(row.id, payload).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadProcess(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onDeleteProcess(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Step',
        message: `Delete this step?`,
        itemName: ``
      }
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
      this.processService.delete(row.id).subscribe(() => { this.loadProcess(); this.toast.success('Record deleted successfully.'); });
    }
    });
  }
}
