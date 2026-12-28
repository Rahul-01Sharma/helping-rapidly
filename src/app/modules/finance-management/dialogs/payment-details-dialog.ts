import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { HttpService } from '../../../core/api/http.service';
import { API_ENDPOINTS } from '../../../core/api/api-endpoints';

@Component({
  host: { class: 'detail-view' },
  selector: 'app-payment-details-dialog',
  standalone: true,
  imports: [RecordOverview, DetailHeader,
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="dialog-container">
      <app-detail-header title="Payment details" section="finance management" />
      
      <mat-dialog-content class="dialog-content">
        @if (isLoading()) {
          <div class="spinner-container">
            <mat-spinner diameter="50"></mat-spinner>
          </div>
        } @else if (!payment) {
          <div class="empty-state">Failed to load payment details.</div>
        } @else {
          <!-- Payment Info -->
          <app-record-overview [heading]="payment.invoiceNumber || 'Payment overview'" section="Payment overview" icon="payments" [status]="payment.status || ''" [values]="payment" [fields]="previewFields" /><p class="preview-timestamp">Transaction date: {{ payment.paidAt ? (payment.paidAt | date:'medium') : (payment.createdOn | date:'medium') }}</p>

          <!-- Entity Details Grid -->
          <div class="grid-container mb-6">
            <div class="grid-title">Parties & Booking Info</div>
            <div class="parties-grid">
              <!-- Customer -->
              <div class="party-card">
                <div class="party-title">Customer Profile</div>
                <div class="info-group">
                  <span class="label">Name</span>
                  <span class="value">{{ payment.customerName || '—' }}</span>
                </div>
                <div class="info-group">
                  <span class="label">Phone</span>
                  <span class="value">{{ payment.customerPhone || '—' }}</span>
                </div>
                <div class="info-group">
                  <span class="label">Email</span>
                  <span class="value">{{ payment.customerEmail || '—' }}</span>
                </div>
              </div>

              <!-- Worker -->
              <div class="party-card">
                <div class="party-title">Assigned Professional</div>
                <div class="info-group">
                  <span class="label">Name</span>
                  <span class="value">{{ payment.workerName || '—' }}</span>
                </div>
                <div class="info-group">
                  <span class="label">Phone</span>
                  <span class="value">{{ payment.workerPhone || '—' }}</span>
                </div>
              </div>

              <!-- Booking -->
              <div class="party-card">
                <div class="party-title">Booking Summary</div>
                <div class="info-group">
                  <span class="label">Booking #</span>
                  <span class="value">{{ payment.bookingNumber || '—' }}</span>
                </div>
                <div class="info-group">
                  <span class="label">Booking Status</span>
                  <span class="value">{{ payment.bookingStatus || '—' }}</span>
                </div>
                <div class="info-group">
                  <span class="label">Scheduled For</span>
                  <span class="value">{{ payment.scheduledAt | date:'medium' }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Financial Breakdown -->
          <div class="grid-container mb-6">
            <div class="grid-title">Financial Breakdown</div>
            <div class="breakdown-box">
              <div class="breakdown-row">
                <span>Total Amount Paid</span>
                <span class="font-semibold">₹{{ payment.amount | number:'1.2-2' }}</span>
              </div>
              <div class="breakdown-row sub-row">
                <span>Platform Fee (Incl. Admin Earning Share)</span>
                <span>₹{{ payment.platformFee | number:'1.2-2' }}</span>
              </div>
              <div class="breakdown-row sub-row">
                <span>GST ({{ payment.gstPercent || 18 }}%)</span>
                <span>₹{{ payment.gstAmount | number:'1.2-2' }}</span>
              </div>
              <div class="breakdown-row sub-row border-b pb-2 mb-2">
                <span>Discount / Coupon Applied ({{ payment.couponCode || 'None' }})</span>
                <span class="text-red-600">-₹{{ payment.discountAmount | number:'1.2-2' }}</span>
              </div>
              <div class="breakdown-row font-medium text-red-700">
                <span>Worker Earnings (Credited to Wallet)</span>
                <span>₹{{ payment.workerEarning | number:'1.2-2' }}</span>
              </div>
              <div class="breakdown-row font-medium text-red-700">
                <span>Admin net Revenue Share</span>
                <span>₹{{ payment.adminEarning | number:'1.2-2' }}</span>
              </div>
            </div>
          </div>

          @if (payment.failureReason) {
            <div class="alert-box alert-error mb-4">
              <strong>Payment Failed:</strong> {{ payment.failureReason }}
            </div>
          }
        }
      </mat-dialog-content>

      <mat-dialog-actions align="end" class="dialog-actions">
<span class="record-preview-note">Read-only preview</span>
        <button mat-button mat-dialog-close>Close</button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container {
      padding: 16px;
      min-width: min(650px, 100%);
      max-width: 800px;
    }
    .dialog-title {
      font-size: 1.4rem;
      font-weight: 700;
      color: #673ab7;
      border-bottom: 2px solid #eee;
      padding-bottom: 8px;
      margin-bottom: 16px;
    }
    .grid-container {
      background: #fafafa;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 14px;
    }
    .grid-title {
      font-size: 0.9rem;
      font-weight: 700;
      color: #3f51b5;
      text-transform: uppercase;
      margin-bottom: 12px;
      letter-spacing: 0.5px;
    }
    .overview-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .parties-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }
    @media (max-width: 720px) {
      .overview-grid, .parties-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 480px) {
      .overview-grid, .parties-grid { grid-template-columns: minmax(0, 1fr); }
    }
    .party-card {
      background: #fff;
      border: 1px solid #eee;
      border-radius: 6px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .party-title {
      font-size: 0.8rem;
      font-weight: 600;
      color: #757575;
      border-bottom: 1px dashed #eee;
      padding-bottom: 4px;
      margin-bottom: 4px;
    }
    .info-group {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .label {
      font-size: 0.72rem;
      color: #9e9e9e;
      text-transform: uppercase;
      font-weight: 600;
    }
    .value {
      font-size: 0.88rem;
      font-weight: 500;
      color: #212121;
    }
    .font-accent {
      font-weight: 700;
      color: #e91e63;
      font-size: 1.05rem;
    }
    .status-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 0.72rem;
      font-weight: 600;
      width: fit-content;
      text-transform: uppercase;
    }
    .breakdown-box {
      display: flex;
      flex-direction: column;
      gap: 6px;
      background: #fff;
      padding: 12px;
      border-radius: 6px;
      border: 1px solid #eee;
    }
    .breakdown-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
    }
    .breakdown-row.sub-row {
      color: #616161;
      padding-left: 12px;
      font-size: 0.8rem;
    }
    .spinner-container {
      display: flex;
      justify-content: center;
      padding: 32px;
    }
    .empty-state {
      text-align: center;
      padding: 32px;
      color: #757575;
      font-style: italic;
    }
    .alert-box {
      padding: 10px 14px;
      border-radius: 6px;
      font-size: 0.85rem;
    }
    .alert-error {
      background: #ffebee;
      color: #c62828;
      border: 1px solid #ffcdd2;
    }
    
    .status-success { background: #e8f5e9; color: #2e7d32; }
    .status-initiated { background: #e3f2fd; color: #1565c0; }
    .status-pending { background: #fff3e0; color: #ef6c00; }
    .status-failed { background: #ffebee; color: #c62828; }
  `]
})
export class PaymentDetailsDialog implements OnInit {
  readonly previewFields: PreviewField[] = [{"key":"amount","label":"Payment amount","type":"currency"},{"key":"paymentMethod","label":"Payment method"},{"key":"paymentGateway","label":"Payment gateway"},{"key":"gatewayOrderId","label":"Gateway order ID"},{"key":"gatewayPaymentId","label":"Gateway payment ID"},{"key":"invoiceNumber","label":"Invoice number"}];
  private http = inject(HttpService);
  private dialogRef = inject(MatDialogRef<PaymentDetailsDialog>);
  private data = inject(MAT_DIALOG_DATA);

  paymentId: string = this.data.paymentId;
  payment: any = null;
  isLoading = signal(false);

  ngOnInit(): void {
    this.loadPaymentDetails();
  }

  async loadPaymentDetails(): Promise<void> {
    this.isLoading.set(true);
    try {
      const response = await this.http.getData<any>(API_ENDPOINTS.PAYMENT.GET_BY_ID(this.paymentId));
      this.payment = response;
    } catch (err) {
      console.error('Failed to load payment detail modal', err);
    } finally {
      this.isLoading.set(false);
    }
  }

  getStatusClass(status: string): string {
    const s = (status || '').toLowerCase();
    if (s === 'success' || s === 'completed' || s === 'captured') return 'status-success';
    if (s === 'initiated' || s === 'created' || s === 'authorized') return 'status-initiated';
    if (s === 'pending') return 'status-pending';
    return 'status-failed';
  }
}


