import { ToastService } from '../../../../services/toast.service';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { Component, input, signal, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { ServiceFaqService } from '../../../../services/service-faq.service';
import { ServiceFaqDialog } from '../../dialogs/service-faq-dialog/service-faq-dialog';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-service-faqs-tab',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTable],
  template: `
    <div class="tab-header">
      <h3 class="tab-title">Frequently Asked Questions</h3>
      <button mat-raised-button color="primary" (click)="onAddFaq()">
        <mat-icon>add</mat-icon> Add FAQ
      </button>
    </div>

    <app-data-table 
      [data]="data()" 
      [columns]="columns"
      [totalItems]="data().length"
      [isLoading]="isLoading()"
      [actions]="['edit', 'delete']"
      (editItem)="onEditFaq($event)"
      (deleteItem)="onDeleteFaq($event)">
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
export class ServiceFaqsTabComponent implements OnInit {
  private toast = inject(ToastService);
  serviceId = input.required<string>();
  private faqService = inject(ServiceFaqService);
  private dialog = inject(MatDialog);

  isLoading = signal(false);
  data = signal<any[]>([]);

  columns: TableColumn[] = [
    { columnDef: 'order', header: 'Order', cell: (r: any) => r.displayOrder?.toString() || '0' },
    { columnDef: 'question', header: 'Question', cell: (r: any) => r.question },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive') },
  ];

  ngOnInit(): void {
    this.loadFaqs();
  }

  loadFaqs(): void {
    this.isLoading.set(true);
    this.faqService.getAll(100, 1, { serviceId: this.serviceId() }).subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.data.set(res.data.data || res.data);
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load FAQs', err);
        this.isLoading.set(false);
      }
    });
  }

  onAddFaq(): void {
    const dialogRef = this.dialog.open(ServiceFaqDialog, {
      width: '600px',
      data: { serviceId: this.serviceId() }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.faqService.create(result).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadFaqs(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onEditFaq(row: any): void {
    const dialogRef = this.dialog.open(ServiceFaqDialog, {
      width: '600px',
      data: { serviceId: this.serviceId(), faq: row }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.faqService.update(row.id, result).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadFaqs(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onDeleteFaq(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Record',
        message: `Delete this FAQ?`,
        itemName: ``
      }
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
      this.faqService.delete(row.id).subscribe(() => { this.loadFaqs(); this.toast.success('Record deleted successfully.'); });
    }
    });
  }
}
