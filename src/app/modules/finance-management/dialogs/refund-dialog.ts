import { Component, signal, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormDialogShellComponent } from '../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-refund-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    CommonModule, ReactiveFormsModule, FormDialogShellComponent, MatButtonModule,
    MatInputModule, MatSelectModule, MatFormFieldModule, MatIconModule
  ],
  template: `

    <form [formGroup]="form">
      <app-form-dialog-shell 
        title="Initiate Refund"
        [disabled]="form.invalid || isSubmitting()"
        [isLoading]="isSubmitting()"
        cancelText="Cancel"
        (submit)="onSubmit()"
        (cancel)="onCancel()">
        
        <div class="flex flex-col gap-4 w-full">
          <div class="flex gap-3">
            <div class="flex-1 p-3 rounded-lg bg-gray-50 border border-gray-200">
              <p class="text-[10px] font-bold uppercase tracking-wider text-gray-500">Booking</p>
              <p class="text-sm font-semibold text-gray-800 mt-0.5">{{ data.bookingNumber || '—' }}</p>
            </div>
            <div class="flex-1 p-3 rounded-lg bg-gray-50 border border-gray-200">
              <p class="text-[10px] font-bold uppercase tracking-wider text-gray-500">Payment Amount</p>
              <p class="text-sm font-semibold text-gray-800 mt-0.5">₹{{ data.amount || 0 }}</p>
            </div>
          </div>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Refund Type</mat-label>
            <mat-select formControlName="refundType">
              <app-multiselect-tools label="Refund Type" />
              <mat-option [value]="0">Full Refund</mat-option>
              <mat-option [value]="1">Partial Refund</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Refund Amount (₹)</mat-label>
            <input matInput type="number" formControlName="refundAmount">
            <mat-error *ngIf="form.get('refundAmount')?.hasError('required')">Amount is required</mat-error>
            <mat-error *ngIf="form.get('refundAmount')?.hasError('min')">Amount must be greater than 0</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Reason</mat-label>
            <mat-select formControlName="refundReason">
              <app-multiselect-tools label="Reason" />
              <mat-option value="Customer Request">Customer Request</mat-option>
              <mat-option value="Service Not Rendered">Service Not Rendered</mat-option>
              <mat-option value="Duplicate Payment">Duplicate Payment</mat-option>
              <mat-option value="Service Issue">Service Issue</mat-option>
              <mat-option value="Cancellation Approved">Cancellation Approved</mat-option>
              <mat-option value="Other">Other</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Admin Notes (optional)</mat-label>
            <textarea matInput formControlName="adminNotes" rows="2" placeholder="Internal notes about this refund..."></textarea>
          </mat-form-field>
        </div>

      </app-form-dialog-shell>
    </form>
  
`
})
export class RefundDialog {
  isSubmitting = signal(false);
  onCancel() { this.dialogRef?.close(); }

  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<RefundDialog>);
  data = inject(MAT_DIALOG_DATA);

  form: FormGroup = this.fb.group({
    refundType: [0, Validators.required],
    refundAmount: [this.data.amount || '', [Validators.required, Validators.min(1)]],
    refundReason: ['Customer Request', Validators.required],
    adminNotes: [''],
  });

  onSubmit() {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    }
  }
}

