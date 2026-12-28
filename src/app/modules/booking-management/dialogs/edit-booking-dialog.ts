import { Component, inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { BookingApiService } from '../../../services/booking-api.service';
import { CustomerApiService } from '../../../services/customer-api.service';
import { WorkerApiService } from '../../../services/api-services';
import { ServiceItemService } from '../../../services/service.service';
import { QueryBuilder } from '../../../core/api/query-builder';
import { personOptionLabel } from '../../../shared/utils/person-option-label';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-edit-booking-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule
  ],
  template: `
    <div class="dialog-container">
      <div class="dialog-header">
        <h2 mat-dialog-title class="dialog-title">Edit Booking</h2>
        <button mat-icon-button mat-dialog-close class="close-btn">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      @if (saveError()) {
        <div class="save-alert" role="alert" aria-atomic="true">
          <mat-icon class="save-alert-icon" aria-hidden="true">error_outline</mat-icon>
          <div class="save-alert-copy">
            <h3>Unable to update booking</h3>
            <p>{{ saveError() }}</p>
          </div>
          <button mat-icon-button type="button" class="save-alert-dismiss"
            aria-label="Dismiss booking update alert" (click)="saveError.set(null)">
            <mat-icon>close</mat-icon>
          </button>
        </div>
      }

      <mat-dialog-content class="dialog-content">
        <form [formGroup]="form" class="edit-form">
          
          <div class="form-row">
            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Customer</mat-label>
              <mat-select formControlName="customerId">
                <app-multiselect-tools label="Customer" />
                @for (c of customers(); track c.id) {
                  <mat-option [value]="c.id">{{ personLabel(c) }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Worker</mat-label>
              <mat-select formControlName="assignedWorkerId">
                <app-multiselect-tools label="Worker" />
                <mat-option [value]="null">None</mat-option>
                @for (w of workers(); track w.id) {
                  <mat-option [value]="w.id">{{ personLabel(w, 'Worker') }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>

          <div class="form-row">
            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Service</mat-label>
              <mat-select formControlName="serviceId">
                <app-multiselect-tools label="Service" />
                @for (s of services(); track s.id) {
                  <mat-option [value]="s.id">{{ s.name }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Amount (₹)</mat-label>
              <input matInput type="number" formControlName="totalAmount" />
            </mat-form-field>
          </div>

          <div class="form-row">
            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Service Date</mat-label>
              <input matInput type="date" formControlName="scheduledDate" />
            </mat-form-field>

            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Time Slot</mat-label>
              <input matInput type="time" formControlName="scheduledTime" />
            </mat-form-field>
          </div>

          <div class="form-row">
            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Booking Status</mat-label>
              <mat-select formControlName="status">
                <app-multiselect-tools label="Booking Status" />
                @for (option of bookingStatusOptions; track option.value) {
                  <mat-option [value]="option.value">{{ option.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="form-field">
              <mat-label>Payment Status</mat-label>
              <mat-select formControlName="paymentStatus">
                <app-multiselect-tools label="Payment Status" />
                @for (option of paymentStatusOptions; track option.value) {
                  <mat-option [value]="option.value">{{ option.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Customer Notes</mat-label>
            <textarea matInput formControlName="customerNotes" rows="2"></textarea>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Admin Notes</mat-label>
            <textarea matInput formControlName="adminNotes" rows="2"></textarea>
          </mat-form-field>
        </form>
      </mat-dialog-content>

      <mat-dialog-actions align="end" class="dialog-actions">
        <button mat-button mat-dialog-close>Cancel</button>
        <button mat-raised-button color="primary" [disabled]="form.invalid || isSaving()" (click)="onSave()">
          {{ isSaving() ? 'Saving...' : 'Save Changes' }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container {
      padding: 20px;
      width: 100%;
      max-width: 600px;
      box-sizing: border-box;
    }
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    .dialog-title {
      font-size: 1.25rem;
      font-weight: 600;
      margin: 0;
    }
    .dialog-content {
      max-height: 70vh !important;
      overflow-y: auto !important;
    }
    .save-alert {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      margin: 0 0 20px;
      padding: 14px 12px 14px 16px;
      border: 1px solid #fecaca;
      border-left: 4px solid #dc2626;
      border-radius: 12px;
      background: #fff5f5;
      color: #991b1b;
    }
    .save-alert-icon { flex-shrink: 0; margin-top: 2px; }
    .save-alert-copy { flex: 1; min-width: 0; }
    .save-alert-copy h3 { margin: 0 0 4px; font-size: 14px; font-weight: 600; }
    .save-alert-copy p { margin: 0; font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; white-space: pre-line; }
    .save-alert-dismiss { flex-shrink: 0; margin: -8px -6px -8px 0; color: #991b1b; }
    .edit-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .form-row {
      display: flex;
      gap: 16px;
    }
    .form-field {
      flex: 1;
    }
    .full-width {
      width: 100%;
    }
    .dialog-actions {
      margin-top: 16px;
      padding-bottom: 0;
    }
  `]
})
export class EditBookingDialog implements OnInit {
  readonly personLabel = personOptionLabel;
  private fb = inject(FormBuilder);
  private bookingService = inject(BookingApiService);
  private customerService = inject(CustomerApiService);
  private workerService = inject(WorkerApiService);
  private serviceItemService = inject(ServiceItemService);
  private dialogRef = inject(MatDialogRef<EditBookingDialog>);
  private data = inject(MAT_DIALOG_DATA);

  booking = this.data.booking;
  
  customers = signal<any[]>([]);
  workers = signal<any[]>([]);
  services = signal<any[]>([]);
  isSaving = signal(false);
  saveError = signal<string | null>(null);

  form: FormGroup;

  bookingStatusOptions: { value: number | string; label: string }[] = [
    { value: 0, label: 'Pending' },
    { value: 1, label: 'Confirmed' },
    { value: 2, label: 'Assigned' },
    { value: 3, label: 'On The Way' },
    { value: 4, label: 'Arrived' },
    { value: 5, label: 'In Progress' },
    { value: 6, label: 'Completed (OTP)' },
    { value: 7, label: 'Completed' },
    { value: 8, label: 'Cancelled' },
    { value: 9, label: 'Rejected' },
    { value: 10, label: 'Refunded' },
    { value: 11, label: 'Pending Worker Acceptance' },
    { value: 12, label: 'No Worker Available' },
  ];
  paymentStatusOptions: { value: number | string; label: string }[] = [
    { value: 0, label: 'Pending' },
    { value: 1, label: 'Paid' },
    { value: 2, label: 'Failed' },
    { value: 3, label: 'Refunded' },
  ];

  private normalizeStatus(value: unknown, options: { value: number | string; label: string }[]): number | string | null {
    if (value === null || value === undefined || value === '') return null;
    const raw = String(value).trim();
    if (!raw) return null;
    const normalizeLabel = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
    const match = options.find(option => String(option.value) === raw
      || normalizeLabel(option.label) === normalizeLabel(raw));
    if (match) return match.value;
    // Preserve newer/unknown API statuses instead of defaulting an existing record to Pending.
    const current = typeof value === 'number' ? value : raw;
    options.push({ value: current, label: `Current status: ${raw}` });
    return current;
  }

  constructor() {
    const scheduledAt = this.booking.scheduledAt ? new Date(this.booking.scheduledAt) : null;
    let dateStr = '';
    let timeStr = '';
    
    if (scheduledAt) {
      dateStr = scheduledAt.getFullYear() + '-' + String(scheduledAt.getMonth() + 1).padStart(2, '0') + '-' + String(scheduledAt.getDate()).padStart(2, '0');
      timeStr = String(scheduledAt.getHours()).padStart(2, '0') + ':' + String(scheduledAt.getMinutes()).padStart(2, '0');
    }

    this.form = this.fb.group({
      customerId: [this.booking.customerId, Validators.required],
      assignedWorkerId: [this.booking.assignedWorkerId],
      serviceId: [this.booking.serviceId, Validators.required],
      totalAmount: [this.booking.totalAmount, [Validators.required, Validators.min(0)]],
      scheduledDate: [dateStr, Validators.required],
      scheduledTime: [timeStr, Validators.required],
      status: [this.normalizeStatus(this.booking.status, this.bookingStatusOptions), Validators.required],
      paymentStatus: [this.normalizeStatus(this.booking.paymentStatus, this.paymentStatusOptions), Validators.required],
      customerNotes: [this.booking.customerNotes || ''],
      adminNotes: [this.booking.adminNotes || '']
    });
  }

  ngOnInit() {
    this.loadDropdownData();
  }

  async loadDropdownData() {
    try {
      const query = QueryBuilder.create().withPage(1, 1000).build();
      
      this.customerService.loadAll(query).then(() => {
        this.customers.set(this.customerService.items() || []);
      });

      this.workerService.loadAll(query).then(() => {
        this.workers.set(this.workerService.items() || []);
      });

      this.serviceItemService.getServices(1000, 1, '').subscribe({
        next: (res) => {
          if (res.data?.data) {
            this.services.set(res.data.data);
          }
        }
      });
    } catch (err) {
      console.error('Failed to load data for edit form', err);
    }
  }

  async onSave() {
    if (this.form.invalid || this.isSaving()) return;

    this.saveError.set(null);
    this.isSaving.set(true);
    try {
      const values = this.form.value;
      
      let scheduledAt = this.booking.scheduledAt;
      if (values.scheduledDate && values.scheduledTime) {
        scheduledAt = new Date(`${values.scheduledDate}T${values.scheduledTime}:00`).toISOString();
      }

      const updatePayload = {
        ...this.booking,
        customerId: values.customerId,
        assignedWorkerId: values.assignedWorkerId === 'null' ? null : values.assignedWorkerId,
        serviceId: values.serviceId,
        totalAmount: values.totalAmount,
        scheduledAt,
        status: values.status,
        paymentStatus: values.paymentStatus,
        customerNotes: values.customerNotes,
        adminNotes: values.adminNotes
      };

      await this.bookingService.update(this.booking.id, updatePayload);
      this.dialogRef.close(true);
    } catch (err) {
      console.error('Failed to update booking', err);
      this.saveError.set(this.getSaveErrorMessage(err));
    } finally {
      this.isSaving.set(false);
    }
  }

  private getSaveErrorMessage(error: unknown): string {
    const fallback = 'We couldn’t save your changes. Please try again.';
    const body = error instanceof HttpErrorResponse ? error.error : error;
    if (body && typeof body === 'object') {
      const { messages, message } = body as { messages?: unknown; message?: unknown };
      if (Array.isArray(messages)) {
        const text = messages.filter((item): item is string => typeof item === 'string' && !!item.trim());
        if (text.length) return text.join('\n');
      }
      if (typeof message === 'string' && message.trim()) return message;
    }
    return fallback;
  }
}
