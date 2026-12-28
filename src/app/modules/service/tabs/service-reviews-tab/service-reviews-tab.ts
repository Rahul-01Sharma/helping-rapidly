import { ToastService } from '../../../../services/toast.service';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { Component, input, signal, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { ServiceReviewService } from '../../../../services/service-review.service';
import { ServiceReviewDialog } from '../../dialogs/service-review-dialog/service-review-dialog';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-service-reviews-tab',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTable],
  template: `
    <div class="tab-header">
      <h3 class="tab-title">Customer Reviews</h3>
      <button mat-raised-button color="primary" (click)="onAddReview()">
        <mat-icon>add</mat-icon> Add Review
      </button>
    </div>

    <app-data-table 
      [data]="data()" 
      [columns]="columns"
      [totalItems]="data().length"
      [isLoading]="isLoading()"
      [actions]="['edit', 'delete']"
      (editItem)="onEditReview($event)"
      (deleteItem)="onDeleteReview($event)">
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
export class ServiceReviewsTabComponent implements OnInit {
  private toast = inject(ToastService);
  serviceId = input.required<string>();
  private reviewService = inject(ServiceReviewService);
  private dialog = inject(MatDialog);

  isLoading = signal(false);
  data = signal<any[]>([]);

  columns: TableColumn[] = [
    { columnDef: 'customerId', header: 'Customer', cell: (r: any) => r.customerName || r.customerId },
    { columnDef: 'rating', header: 'Rating', cell: (r: any) => r.rating ? `${r.rating} ⭐` : 'N/A' },
    { columnDef: 'reviewText', header: 'Review', cell: (r: any) => r.reviewText?.length > 50 ? r.reviewText.substring(0, 50) + '...' : r.reviewText },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive') },
  ];

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    this.isLoading.set(true);
    this.reviewService.getAll(100, 1, { serviceId: this.serviceId() }).subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.data.set(res.data.data || res.data);
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load reviews', err);
        this.isLoading.set(false);
      }
    });
  }

  onAddReview(): void {
    const dialogRef = this.dialog.open(ServiceReviewDialog, {
      width: '600px',
      data: { serviceId: this.serviceId() }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.reviewService.create(result).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadReviews(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onEditReview(row: any): void {
    const dialogRef = this.dialog.open(ServiceReviewDialog, {
      width: '600px',
      data: { serviceId: this.serviceId(), review: row }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.reviewService.update(row.id, result).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadReviews(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onDeleteReview(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Review',
        message: `Delete this review?`,
        itemName: ``
      }
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
      this.reviewService.delete(row.id).subscribe(() => { this.loadReviews(); this.toast.success('Record deleted successfully.'); });
    }
    });
  }
}
