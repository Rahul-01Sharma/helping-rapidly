import { Component, signal, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormDialogShellComponent } from '../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { CommonModule } from '@angular/common';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-amc-form-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    CommonModule, ReactiveFormsModule, FormDialogShellComponent, MatButtonModule,
    MatInputModule, MatSelectModule, MatDatepickerModule, MatFormFieldModule
  ],
  template: `

    <form [formGroup]="form">
      <app-form-dialog-shell 
        [title]="data.item ? 'Edit Agreement/Membership' : 'Create New Agreement/Membership'"
        [disabled]="form.invalid || isSubmitting()"
        [isLoading]="isSubmitting()"
        cancelText="Cancel"
        (submit)="onSubmit()"
        (cancel)="onCancel()">
        
        <div class="flex flex-col gap-4 w-full">
          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Customer Name</mat-label>
            <input matInput formControlName="customerName" placeholder="e.g. Ramesh Khanna">
            <mat-error *ngIf="form.get('customerName')?.hasError('required')">Name is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Agreement Type</mat-label>
            <mat-select formControlName="type">
              <app-multiselect-tools label="Agreement Type" />
              <mat-option value="AMC">AMC (Annual Maintenance Contract)</mat-option>
              <mat-option value="Membership">Membership</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Plan Name</mat-label>
            <input matInput formControlName="planName" placeholder="e.g. Gold AC Cover / Elite Membership">
            <mat-error *ngIf="form.get('planName')?.hasError('required')">Plan Name is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Start Date</mat-label>
            <input matInput [matDatepicker]="startPicker" formControlName="startDate">
            <mat-datepicker-toggle matSuffix [for]="startPicker"></mat-datepicker-toggle>
            <mat-datepicker #startPicker></mat-datepicker>
            <mat-error *ngIf="form.get('startDate')?.hasError('required')">Start Date is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>End Date</mat-label>
            <input matInput [matDatepicker]="endPicker" formControlName="endDate">
            <mat-datepicker-toggle matSuffix [for]="endPicker"></mat-datepicker-toggle>
            <mat-datepicker #endPicker></mat-datepicker>
            <mat-error *ngIf="form.get('endDate')?.hasError('required')">End Date is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Amount (₹)</mat-label>
            <input matInput type="number" formControlName="amount">
            <mat-error *ngIf="form.get('amount')?.hasError('required')">Amount is required</mat-error>
            <mat-error *ngIf="form.get('amount')?.hasError('min')">Amount must be greater than 0</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Status</mat-label>
            <mat-select formControlName="status">
              <app-multiselect-tools label="Status" />
              <mat-option value="Active">Active</mat-option>
              <mat-option value="Expired">Expired</mat-option>
              <mat-option value="Renewal Due">Renewal Due</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Payment Status</mat-label>
            <mat-select formControlName="paymentStatus">
              <app-multiselect-tools label="Payment Status" />
              <mat-option value="Paid">Paid</mat-option>
              <mat-option value="Pending">Pending</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

      </app-form-dialog-shell>
    </form>
  
`
})
export class AmcFormDialog {
  isSubmitting = signal(false);
  onCancel() { this.dialogRef?.close(); }

  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<AmcFormDialog>);
  data = inject(MAT_DIALOG_DATA);

  form: FormGroup = this.fb.group({
    customerName: [this.data.item?.customerName || '', Validators.required],
    type: [this.data.item?.type || 'AMC', Validators.required],
    planName: [this.data.item?.planName || '', Validators.required],
    startDate: [this.data.item?.startDate ? new Date(this.data.item.startDate) : new Date(), Validators.required],
    endDate: [this.data.item?.endDate ? new Date(this.data.item.endDate) : new Date(new Date().setFullYear(new Date().getFullYear() + 1)), Validators.required],
    amount: [this.data.item?.amount || '', [Validators.required, Validators.min(0)]],
    status: [this.data.item?.status || 'Active', Validators.required],
    paymentStatus: [this.data.item?.paymentStatus || 'Paid', Validators.required]
  });

  onSubmit() {
    if (this.form.valid) {
      const val = this.form.value;
      val.startDate = new Date(val.startDate).toISOString().split('T')[0];
      val.endDate = new Date(val.endDate).toISOString().split('T')[0];
      this.dialogRef.close(val);
    }
  }
}

