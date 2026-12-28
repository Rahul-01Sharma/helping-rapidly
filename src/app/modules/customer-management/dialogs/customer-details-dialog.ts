import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpService } from '../../../core/api/http.service';
import { toBookingStatusValue } from '../../../shared/utils/booking-status.util';

export interface CustomerDetailsDialogData {
  customer: {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    email?: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    gender?: number;
    referralCode?: string;
    loyaltyPoints?: number;
    totalSpend?: number;
  };
}

@Component({
  host: { class: 'detail-view' },
  selector: 'app-customer-details-dialog',
  standalone: true,
  imports: [RecordOverview, DetailHeader,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    DatePipe,
    CurrencyPipe,
  ],
  templateUrl: './customer-details-dialog.html',
  styleUrl: './customer-details-dialog.scss',
})
export class CustomerDetailsDialog implements OnInit {
  get previewValues(): Record<string, any> { return { ...this.data.customer, genderLabel: this.getGenderName(this.data.customer.gender) }; }
  readonly previewFields: PreviewField[] = [{"key":"loyaltyPoints","label":"Loyalty points","metric":true},{"key":"id","label":"Customer ID"},{"key":"phoneNumber","label":"Phone number"},{"key":"email","label":"Email address"},{"key":"dateOfBirth","label":"Date of birth","type":"date"},{"key":"genderLabel","label":"Gender"},{"key":"referralCode","label":"Referral code"}];
  dialogRef = inject(MatDialogRef<CustomerDetailsDialog>);
  data: CustomerDetailsDialogData = inject(MAT_DIALOG_DATA);
  private http = inject(HttpService);

  isLoading = signal(false);
  bookings = signal<any[]>([]);

  ngOnInit(): void {
    this.loadBookings();
  }

  async loadBookings(): Promise<void> {
    this.isLoading.set(true);
    try {
      const res = await this.http.postPagedData<any, any>('/Booking/get-all', {
        customerId: this.data.customer.id,
        pageSize: 100,
        pageNumber: 1,
      });
      this.bookings.set(res.data || []);
    } catch (err) {
      console.error('Failed to load customer bookings:', err);
    } finally {
      this.isLoading.set(false);
    }
  }

  getGenderName(gender?: number): string {
    if (gender === undefined || gender === null) return '—';
    const names = ['Male', 'Female', 'Other'];
    return names[gender] ?? 'Unknown';
  }

  getStatusName(value: number | string): string {
    const status = toBookingStatusValue(value);
    const statuses = [
      'Pending',
      'Confirmed',
      'Worker Assigned',
      'Worker On The Way',
      'Worker Arrived',
      'Service Started',
      'Completed (Pending OTP)',
      'Completed',
      'Cancelled',
      'Rejected',
      'Refunded',
      'Pending Worker Acceptance',
      'No Worker Available',
    ];
    return statuses[status] ?? 'Unknown';
  }

  getStatusBadgeClass(value: number | string): string {
    const status = toBookingStatusValue(value);
    switch (status) {
      case 0:
      case 6:
      case 11:
        return 'status-pending';
      case 1:
      case 2:
      case 3:
      case 4:
      case 5:
        return 'status-active';
      case 7:
        return 'status-completed';
      case 8:
      case 9:
      case 12:
        return 'status-rejected';
      default:
        return 'status-inactive';
    }
  }

  onClose(): void {
    this.dialogRef.close();
  }
}
