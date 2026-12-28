import { signal,  Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatCardModule } from '@angular/material/card';

import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { sortRows } from '../../../../shared/utils/table-sort.util';
import { ReviewService, BookingReview, ServiceReview, ReviewStats } from '../../../../services/review.service';
import { ToastService } from '../../../../services/toast.service';
import { ReviewDetailsDialog } from '../../components/review-details-dialog/review-details-dialog';
import { PageEvent } from '@angular/material/paginator';

@Component({
  selector: 'app-reviews-page',
  standalone: true,
  imports: [
    CommonModule,
    MatTabsModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatCardModule,
    PageHeader,
    StatCard,
    DataTable
  ],
  templateUrl: './reviews-page.html',
  styleUrls: ['./reviews-page.scss']
})
export class ReviewsPage implements OnInit {
  sortColumn = signal<string>('');
  sortDirection = signal<any>('');
  private reviewService = inject(ReviewService);
  private toastService = inject(ToastService);
  private dialog = inject(MatDialog);

  stats: ReviewStats | null = null;
  
  // Booking Reviews State
  bookingReviews: BookingReview[] = [];
  bookingTotalCount = 0;
  bookingPageSize = 10;
  bookingPageNumber = 1;
  bookingLoading = false;

  // Service Reviews State
  serviceReviews: ServiceReview[] = [];
  serviceTotalCount = 0;
  servicePageSize = 10;
  servicePageNumber = 1;
  serviceLoading = false;

  bookingColumns: TableColumn[] = [
    { columnDef: 'id', header: 'ID', cell: (r: BookingReview) => r.id },
    { columnDef: 'customerName', header: 'Customer', cell: (r: BookingReview) => r.customerName || r.customerId },
    { columnDef: 'workerName', header: 'Worker', cell: (r: BookingReview) => r.workerName || r.workerId || 'N/A' },
    { columnDef: 'rating', header: 'Rating', sortValue: (r: BookingReview) => r.rating, cell: (r: BookingReview) => '⭐'.repeat(r.rating) + ` (${r.rating})` },
    { columnDef: 'reviewText', header: 'Review', cell: (r: BookingReview) => r.reviewText?.length > 30 ? r.reviewText.substring(0, 30) + '...' : r.reviewText },
    { columnDef: 'createdAt', header: 'Date', sortValue: (r: BookingReview) => (r.createdAt ? new Date(r.createdAt).getTime() : null), cell: (r: BookingReview) => new Date(r.createdAt).toLocaleDateString() },
    { 
      columnDef: 'isPublic', 
      header: 'Visibility', 
      isBadge: true,
      cell: (r: BookingReview) => ({
        text: r.isPublic ? 'Public' : 'Hidden',
        status: r.isPublic ? 'success' : 'warning'
      })
    }
  ];

  serviceColumns: TableColumn[] = [
    { columnDef: 'id', header: 'ID', cell: (r: ServiceReview) => r.id },
    { columnDef: 'customerName', header: 'Customer', cell: (r: ServiceReview) => r.customerName || r.customerId },
    { columnDef: 'serviceName', header: 'Service', cell: (r: ServiceReview) => r.serviceName || r.serviceId },
    { columnDef: 'rating', header: 'Rating', sortValue: (r: ServiceReview) => r.rating, cell: (r: ServiceReview) => '⭐'.repeat(r.rating) + ` (${r.rating})` },
    { columnDef: 'reviewText', header: 'Review', cell: (r: ServiceReview) => r.reviewText?.length > 30 ? r.reviewText.substring(0, 30) + '...' : r.reviewText },
    { columnDef: 'createdAt', header: 'Date', sortValue: (r: ServiceReview) => (r.createdAt ? new Date(r.createdAt).getTime() : null), cell: (r: ServiceReview) => new Date(r.createdAt).toLocaleDateString() }
  ];

  ngOnInit(): void {
    this.loadStats();
    this.loadBookingReviews();
    this.loadServiceReviews();
  }

  loadStats() {
    this.reviewService.getReviewStats().subscribe({
      next: (res: any) => {
        // Handle generic ApiResponse wrapper if present
        this.stats = res.data ? res.data : res;
      },
      error: () => this.toastService.error('Failed to load review stats')
    });
  }

  loadBookingReviews() {
    this.bookingLoading = true;
    this.reviewService.getBookingReviews(this.bookingPageNumber, this.bookingPageSize).subscribe({
      next: (res: any) => {
        const data = res.data ? res.data : res;
        this.bookingReviews = sortRows(data.items || data.data || [], this.bookingColumns, this.sortColumn(), this.sortDirection());
        this.bookingTotalCount = data.totalCount || 0;
        this.bookingLoading = false;
      },
      error: () => {
        this.toastService.error('Failed to load booking reviews');
        this.bookingLoading = false;
      }
    });
  }

  loadServiceReviews() {
    this.serviceLoading = true;
    this.reviewService.getServiceReviews(this.servicePageNumber, this.servicePageSize).subscribe({
      next: (res: any) => {
        const data = res.data ? res.data : res;
        this.serviceReviews = sortRows(data.items || data.data || [], this.serviceColumns, this.sortColumn(), this.sortDirection());
        this.serviceTotalCount = data.totalCount || 0;
        this.serviceLoading = false;
      },
      error: () => {
        this.toastService.error('Failed to load service reviews');
        this.serviceLoading = false;
      }
    });
  }

  onBookingPageChange(event: PageEvent) {
    this.bookingPageNumber = event.pageIndex + 1;
    this.bookingPageSize = event.pageSize;
    this.loadBookingReviews();
  }

  onServicePageChange(event: PageEvent) {
    this.servicePageNumber = event.pageIndex + 1;
    this.servicePageSize = event.pageSize;
    this.loadServiceReviews();
  }

  onBookingAction(event: { action: string, row: any }) {
    if (event.action === 'view') {
      this.viewReview(event.row, 'booking');
    } else if (event.action === 'delete') {
      this.deleteBookingReview(event.row.id);
    } else if (event.action === 'toggleVisibility') {
      this.toggleVisibility(event.row);
    }
  }

  onServiceAction(event: { action: string, row: any }) {
    if (event.action === 'view') {
      this.viewReview(event.row, 'service');
    } else if (event.action === 'delete') {
      this.deleteServiceReview(event.row.id);
    }
  }

  viewReview(review: any, type: 'booking' | 'service') {
    this.dialog.open(ReviewDetailsDialog, {
      width: '500px',
      data: { review, type }
    });
  }

  deleteBookingReview(id: string) {
    if (confirm('Are you sure you want to delete this booking review?')) {
      this.reviewService.deleteBookingReview(id).subscribe({
        next: () => {
          this.toastService.success('Review deleted successfully');
          this.loadBookingReviews();
          this.loadStats();
        },
        error: () => this.toastService.error('Failed to delete review')
      });
    }
  }

  deleteServiceReview(id: string) {
    if (confirm('Are you sure you want to delete this service review?')) {
      this.reviewService.deleteServiceReview(id).subscribe({
        next: () => {
          this.toastService.success('Review deleted successfully');
          this.loadServiceReviews();
          this.loadStats();
        },
        error: () => this.toastService.error('Failed to delete review')
      });
    }
  }

  toggleVisibility(row: BookingReview) {
    const newVisibility = !row.isPublic;
    this.reviewService.updateBookingReviewVisibility(row.id, newVisibility).subscribe({
      next: () => {
        this.toastService.success(`Visibility updated to ${newVisibility ? 'Public' : 'Hidden'}`);
        this.loadBookingReviews();
      },
      error: () => this.toastService.error('Failed to update visibility')
    });
  }

  onSortChange(event: { active: string; direction: string }) {
    // Third click on a header clears the sort. The reviews API has no sort option,
    // so the rows already loaded on screen are re-ordered (no refetch needed).
    this.sortColumn.set(event.direction ? event.active : '');
    this.sortDirection.set(event.direction);
    if (event.direction) {
      this.bookingReviews = sortRows(this.bookingReviews, this.bookingColumns, this.sortColumn(), this.sortDirection());
      this.serviceReviews = sortRows(this.serviceReviews, this.serviceColumns, this.sortColumn(), this.sortDirection());
    } else {
      this.loadBookingReviews();
      this.loadServiceReviews();
    }
  }

}

