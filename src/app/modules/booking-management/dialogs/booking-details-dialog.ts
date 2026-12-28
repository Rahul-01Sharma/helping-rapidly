import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { BookingApiService } from '../../../services/booking-api.service';
import { WorkerApiService } from '../../../services/api-services';
import { QueryBuilder } from '../../../core/api/query-builder';
import { toBookingStatusValue } from '../../../shared/utils/booking-status.util';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

@Component({
  host: { class: 'detail-view' },
  selector: 'app-booking-details-dialog',
  standalone: true,
  imports: [MultiselectTools, RecordOverview, DetailHeader,
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatTabsModule,
    MatTableModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatIconModule
  ],
  template: `
    <div class="dialog-container">
      <app-detail-header [title]="'Booking #' + booking.bookingNumber" section="booking management" />
      
      <mat-dialog-content class="dialog-content">
        <!-- Booking Overview Card -->
        <app-record-overview [heading]="booking.serviceName || 'Booking overview'" section="Booking overview" icon="event" [status]="getStatusText(booking.status)" [values]="booking" [fields]="previewFields" /><p class="preview-timestamp">Scheduled time: {{ booking.scheduledAt | date:'medium' }}</p>
<!-- Dispatch Tabs -->
        <mat-tab-group class="dispatch-tabs" mat-stretch-tabs="false">
          <!-- Dispatch Logs / Broadcast History -->
          <mat-tab label="Broadcast Requests (History)">
            <div class="tab-padding">
              @if (isLoadingDispatch()) {
                <div class="spinner-container">
                  <mat-spinner diameter="40"></mat-spinner>
                </div>
              } @else if (dispatchHistory().length === 0) {
                <div class="empty-state">
                  <mat-icon class="empty-icon">history</mat-icon>
                  <p>No broadcast requests have been sent for this booking yet.</p>
                </div>
              } @else {
                <div class="table-scroll-container">
                  <table mat-table [dataSource]="dispatchHistory()" class="mat-elevation-z1 full-width">
                    <ng-container matColumnDef="worker">
                      <th mat-header-cell *matHeaderCellDef> Worker </th>
                      <td mat-cell *matCellDef="let req"> {{ req.workerName || req.workerId }} </td>
                    </ng-container>
                    <ng-container matColumnDef="status">
                      <th mat-header-cell *matHeaderCellDef> Status </th>
                      <td mat-cell *matCellDef="let req">
                        <span class="badge" [ngClass]="getReqStatusClass(req.requestStatus)">
                          {{ getReqStatusText(req.requestStatus) }}
                        </span>
                      </td>
                    </ng-container>
                    <ng-container matColumnDef="sentAt">
                      <th mat-header-cell *matHeaderCellDef> Sent At </th>
                      <td mat-cell *matCellDef="let req"> {{ req.sentAt | date:'short' }} </td>
                    </ng-container>
                    <ng-container matColumnDef="expiresAt">
                      <th mat-header-cell *matHeaderCellDef> Expiration </th>
                      <td mat-cell *matCellDef="let req"> {{ req.expiresAt | date:'short' }} </td>
                    </ng-container>
                    
                    <tr mat-header-row *matHeaderRowDef="historyColumns"></tr>
                    <tr mat-row *matRowDef="let row; columns: historyColumns;"></tr>
                  </table>
                </div>
              }
            </div>
          </mat-tab>

          <!-- Worker Responses -->
          <mat-tab label="Worker Action Logs">
            <div class="tab-padding">
              @if (isLoadingDispatch()) {
                <div class="spinner-container">
                  <mat-spinner diameter="40"></mat-spinner>
                </div>
              } @else if (workerResponses().length === 0) {
                <div class="empty-state">
                  <mat-icon class="empty-icon">assignment_ind</mat-icon>
                  <p>No responses/actions registered from workers yet.</p>
                </div>
              } @else {
                <div class="table-scroll-container">
                  <table mat-table [dataSource]="workerResponses()" class="mat-elevation-z1 full-width">
                    <ng-container matColumnDef="worker">
                      <th mat-header-cell *matHeaderCellDef> Worker </th>
                      <td mat-cell *matCellDef="let res"> {{ res.workerName || res.workerId }} </td>
                    </ng-container>
                    <ng-container matColumnDef="status">
                      <th mat-header-cell *matHeaderCellDef> Response </th>
                      <td mat-cell *matCellDef="let res">
                        <span class="badge" [ngClass]="getReqStatusClass(res.requestStatus)">
                          {{ getReqStatusText(res.requestStatus) }}
                        </span>
                      </td>
                    </ng-container>
                    <ng-container matColumnDef="reason">
                      <th mat-header-cell *matHeaderCellDef> Reason / Notes </th>
                      <td mat-cell *matCellDef="let res"> {{ res.rejectReason || '—' }} </td>
                    </ng-container>
                    <ng-container matColumnDef="respondedAt">
                      <th mat-header-cell *matHeaderCellDef> Responded At </th>
                      <td mat-cell *matCellDef="let res"> {{ res.respondedAt | date:'short' }} </td>
                    </ng-container>

                    <tr mat-header-row *matHeaderRowDef="responseColumns"></tr>
                    <tr mat-row *matRowDef="let row; columns: responseColumns;"></tr>
                  </table>
                </div>
              }
            </div>
          </mat-tab>

          <!-- Reviews & Feedback -->
          <mat-tab label="Reviews & Feedback">
            <div class="tab-padding">
              @if (!booking.reviews || booking.reviews.length === 0) {
                <div class="empty-state">
                  <mat-icon class="empty-icon">rate_review</mat-icon>
                  <p>No reviews submitted for this booking yet.</p>
                </div>
              } @else {
                <div class="reviews-grid">
                  @for (review of booking.reviews; track review.id) {
                    <div class="review-card" [ngClass]="review.reviewerType === 'Worker' ? 'worker-review' : 'customer-review'">
                      <div class="review-header">
                        <div class="reviewer-info">
                          <span class="reviewer-role-badge" [ngClass]="review.reviewerType === 'Worker' ? 'role-worker' : 'role-customer'">
                            {{ review.reviewerType === 'Worker' ? 'Worker Review (Private)' : 'Customer Review' }}
                          </span>
                          <span class="reviewer-name">
                            {{ review.reviewerType === 'Worker' ? (review.workerName || 'Worker') : (review.customerName || 'Customer') }}
                          </span>
                        </div>
                        <div class="stars-container">
                          @for (star of [1, 2, 3, 4, 5]; track star) {
                            <mat-icon [ngClass]="star <= review.rating ? 'star-filled' : 'star-empty'">star</mat-icon>
                          }
                          <span class="rating-number">{{ review.rating }}.0</span>
                        </div>
                      </div>
                      
                      <div class="review-body">
                        <p class="review-text">"{{ review.reviewText || 'No written comments.' }}"</p>
                      </div>
                      
                      <div class="review-footer">
                        <mat-icon class="footer-icon">calendar_today</mat-icon>
                        <span>Submitted on {{ review.createdOn | date:'mediumDate' }}</span>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </mat-tab>
        </mat-tab-group>

        <!-- Admin Actions Section (Dispatch controls) -->
        <div class="actions-section border-t border-border mt-6 pt-4">
          <h3 class="section-title">Dispatch Control Operations</h3>
          <div class="flex gap-4 items-end mt-2 flex-wrap">
            <button mat-raised-button color="accent" (click)="onRedispatch()" [disabled]="isActionLoading()">
              <span class="flex items-center gap-1">Broadcast Dispatch again</span>
            </button>

            <div class="flex items-center gap-2 direct-assign-box">
              <mat-form-field appearance="outline" class="w-64 compact-field">
                <mat-label>Select Worker to Force Assign</mat-label>
                <mat-select [value]="selectedWorkerId()" (selectionChange)="selectedWorkerId.set($event.value)">
                  <app-multiselect-tools label="workers" />
                  @for (w of workers(); track w.id) {
                    <mat-option [value]="w.id">{{ w.firstName }} {{ w.lastName || '' }} ({{ w.phoneNumber || '' }})</mat-option>
                  }
                </mat-select>
              </mat-form-field>
              <button mat-raised-button color="primary" [disabled]="!selectedWorkerId() || isActionLoading()" (click)="onForceAssign()">
                Force Direct Assign
              </button>
            </div>
          </div>
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end" class="dialog-actions">
        <button mat-button mat-dialog-close>Close</button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container {
      padding: 16px;
      width: 100%;
      box-sizing: border-box;
    }
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(0,0,0,0.08);
      margin-bottom: 16px;
      padding-bottom: 12px;
    }
    .dialog-title {
      font-size: 1.4rem;
      font-weight: 700;
      color: #3f51b5;
      margin: 0;
    }
    .booking-no {
      color: #795548;
      font-family: monospace;
    }
    .close-btn {
      color: #757575;
    }
    .dialog-content {
      max-height: 60vh !important;
      overflow-y: auto !important;
      padding-right: 8px;
    }
    .overview-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      background: #f8f9fa;
      border: 1px solid #e9ecef;
      padding: 16px;
      border-radius: 16px;
      margin-bottom: 20px;
    }
    .info-card {
      display: flex;
      flex-direction: column;
      gap: 4px;
      background: #ffffff;
      border: 1px solid #e9ecef;
      padding: 10px 14px;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    }
    .info-card.full-width {
      grid-column: 1 / -1;
    }
    @media (max-width: 720px) {
      .overview-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 480px) {
      .overview-grid { grid-template-columns: minmax(0, 1fr); }
    }
    .label {
      font-size: 0.7rem;
      color: #6c757d;
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: 0.5px;
    }
    .value {
      font-size: 0.9rem;
      font-weight: 600;
      color: #212529;
    }
    .font-accent-primary {
      color: #3f51b5;
    }
    .font-accent {
      font-weight: 700;
      color: #e91e63;
    }
    .status-badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 700;
      width: fit-content;
    }
    .dispatch-tabs {
      margin-top: 8px;
    }
    .tab-padding {
      padding: 16px 0;
    }
    .full-width {
      width: 100%;
    }
    .spinner-container {
      display: flex;
      justify-content: center;
      padding: 24px;
    }
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 32px;
      color: #6c757d;
      background: #f8f9fa;
      border-radius: 16px;
      border: 1px dashed #dee2e6;
    }
    .empty-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
      margin-bottom: 8px;
      color: #adb5bd;
    }
    .reviews-grid {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .review-card {
      background: #ffffff;
      border-radius: 16px;
      padding: 16px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.04);
      display: flex;
      flex-direction: column;
      gap: 10px;
      position: relative;
    }
    .customer-review {
      border: 1px solid #e3f2fd;
      border-left: 4px solid #1976d2;
    }
    .worker-review {
      border: 1px solid #ffe0b2;
      border-left: 4px solid #f57c00;
    }
    .review-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 8px;
    }
    .reviewer-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .reviewer-role-badge {
      font-size: 0.65rem;
      font-weight: 800;
      text-transform: uppercase;
      padding: 2px 8px;
      border-radius: 20px;
      width: fit-content;
    }
    .role-customer {
      background: #e3f2fd;
      color: #1976d2;
    }
    .role-worker {
      background: #ffe0b2;
      color: #f57c00;
    }
    .reviewer-name {
      font-size: 0.9rem;
      font-weight: 700;
      color: #212529;
    }
    .stars-container {
      display: flex;
      align-items: center;
      gap: 2px;
    }
    .stars-container mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .star-filled {
      color: #ffb300;
    }
    .star-empty {
      color: #e0e0e0;
    }
    .rating-number {
      font-size: 0.8rem;
      font-weight: 700;
      color: #495057;
      margin-left: 6px;
    }
    .review-body {
      background: #f8f9fa;
      padding: 10px 14px;
      border-radius: 12px;
    }
    .review-text {
      font-size: 0.85rem;
      color: #495057;
      font-style: italic;
      margin: 0;
      line-height: 1.4;
    }
    .review-footer {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.7rem;
      color: #868e96;
    }
    .footer-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }
    .table-scroll-container {
      max-height: 250px;
      overflow-y: auto;
      border: 1px solid #e9ecef;
      border-radius: 8px;
    }
    .section-title {
      font-size: 1.05rem;
      font-weight: 600;
      margin-bottom: 8px;
    }
    .badge {
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .compact-field {
      margin-bottom: -16px;
    }
    .direct-assign-box {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    /* Badge Status Classes */
    .status-pending { background: #e0e0e0; color: #424242; }
    .status-confirmed { background: #e3f2fd; color: #1565c0; }
    .status-assigned { background: #e8f5e9; color: #2e7d32; }
    .status-completed { background: #efebe9; color: #4e342e; }
    .status-cancelled { background: #ffebee; color: #c62828; }
    .status-error { background: #fff8e1; color: #f57f17; }
  `]
})
export class BookingDetailsDialog implements OnInit {
  readonly previewFields: PreviewField[] = [{"key":"totalAmount","label":"Total amount","type":"currency"},{"key":"customerName","label":"Customer"},{"key":"assignedWorkerName","label":"Assigned worker"},{"key":"snapshotFullAddress","label":"Address"}];
  private bookingService = inject(BookingApiService);
  private workerService = inject(WorkerApiService);
  private dialogRef = inject(MatDialogRef<BookingDetailsDialog>);
  private data = inject(MAT_DIALOG_DATA);

  booking = this.data.booking;
  
  dispatchHistory = signal<any[]>([]);
  workerResponses = signal<any[]>([]);
  workers = signal<any[]>([]);
  selectedWorkerId = signal<string>('');
  
  isLoadingDispatch = signal(false);
  isActionLoading = signal(false);

  historyColumns = ['worker', 'status', 'sentAt', 'expiresAt'];
  responseColumns = ['worker', 'status', 'reason', 'respondedAt'];

  ngOnInit(): void {
    this.loadDispatchData();
    this.loadWorkersList();
  }

  async loadDispatchData(): Promise<void> {
    this.isLoadingDispatch.set(true);
    try {
      const historyResult = await this.bookingService.getWorkerOffers(this.booking.id, 0, 1, 100);
      this.dispatchHistory.set(historyResult?.data || historyResult || []);

      const responsesResult = await this.bookingService.getWorkerOffers(this.booking.id, 1, 1, 100);
      this.workerResponses.set(responsesResult?.data || responsesResult || []);
    } catch (err) {
      console.error('Failed to load dispatch detail', err);
    } finally {
      this.isLoadingDispatch.set(false);
    }
  }

  async loadWorkersList(): Promise<void> {
    try {
      const query = QueryBuilder.create().withPage(1, 1000).build();
      await this.workerService.loadAll(query);
      this.workers.set(this.workerService.items() || []);
    } catch (err) {
      console.error('Failed to load workers list', err);
    }
  }

  async onRedispatch(): Promise<void> {
    this.isActionLoading.set(true);
    try {
      await this.bookingService.redispatch(this.booking.id);
      alert('Re-dispatch broadcast sent successfully!');
      this.loadDispatchData();
    } catch (err: any) {
      alert('Redispatch operation failed: ' + err.message);
    } finally {
      this.isActionLoading.set(false);
    }
  }

  async onForceAssign(): Promise<void> {
    if (!this.selectedWorkerId()) return;
    this.isActionLoading.set(true);
    try {
      await this.bookingService.forceAssign(this.booking.id, this.selectedWorkerId());
      alert('Worker assigned successfully!');
      this.dialogRef.close(true); // Close with true to signal reloading parent grid
    } catch (err: any) {
      alert('Force direct assign failed: ' + err.message);
    } finally {
      this.isActionLoading.set(false);
    }
  }

  getStatusText(value: number | string): string {
    const status = toBookingStatusValue(value);
    return ['Pending', 'Confirmed', 'Worker Assigned', 'Worker On The Way', 'Worker Arrived', 'Service Started', 'Completed (Pending OTP)', 'Completed', 'Cancelled', 'Rejected', 'Refunded', 'Pending Worker Acceptance', 'No Worker Available'][status] || 'Unknown';
  }

  getStatusClass(value: number | string): string {
    const status = toBookingStatusValue(value);
    if (status === 0 || status === 1 || status === 11) return 'status-confirmed';
    if (status >= 2 && status <= 5) return 'status-assigned';
    if (status === 6 || status === 7) return 'status-completed';
    if (status === 8) return 'status-cancelled';
    return 'status-error';
  }

  getReqStatusText(status: number): string {
    return ['Pending', 'Accepted', 'Rejected', 'Expired', 'Cancelled'][status] || 'Unknown';
  }

  getReqStatusClass(status: number): string {
    return ['status-pending', 'status-assigned', 'status-cancelled', 'status-error', 'status-pending'][status] || 'status-pending';
  }
}
