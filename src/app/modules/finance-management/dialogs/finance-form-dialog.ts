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
import { formError, noBlank, toYmd } from '../../../core/utilities/utils';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-finance-form-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    CommonModule, ReactiveFormsModule, FormDialogShellComponent, MatButtonModule,
    MatInputModule, MatSelectModule, MatDatepickerModule, MatFormFieldModule
  ],
  template: `
    <form [formGroup]="form" novalidate>
      <app-form-dialog-shell
        [title]="data.item ? 'Edit Transaction' : 'Add Transaction'"
        [disabled]="isSubmitting()"
        [isLoading]="isSubmitting()"
        cancelText="Cancel"
        (submit)="onSubmit()"
        (cancel)="onCancel()">

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 w-full">
          <mat-form-field appearance="outline">
            <mat-label>Transaction Type</mat-label>
            <mat-select formControlName="type">
              <app-multiselect-tools label="Transaction Type" />
              <mat-option value="Revenue">Revenue</mat-option>
              <mat-option value="Expense">Expense</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Category</mat-label>
            <mat-select formControlName="category">
              <app-multiselect-tools label="Category" />
              @for (c of categories; track c) {
                <mat-option [value]="c">{{ c }}</mat-option>
              }
            </mat-select>
            <mat-error>{{ err('category') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Amount (₹)</mat-label>
            <input matInput type="number" min="0" step="0.01" formControlName="amount">
            <mat-error>{{ err('amount') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Party Name (Customer/Vendor)</mat-label>
            <input matInput formControlName="customerName" maxlength="100" placeholder="e.g. Rajesh Kumar">
            <mat-error>{{ err('customerName') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Payment Method</mat-label>
            <mat-select formControlName="paymentMethod">
              <app-multiselect-tools label="Payment Method" />
              <mat-option value="UPI">UPI</mat-option>
              <mat-option value="Card">Card</mat-option>
              <mat-option value="Cash">Cash</mat-option>
              <mat-option value="Net Banking">Net Banking</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select formControlName="status">
              <app-multiselect-tools label="Status" />
              <mat-option value="Paid">Paid</mat-option>
              <mat-option value="Pending">Pending</mat-option>
              <mat-option value="Failed">Failed</mat-option>
              <mat-option value="Outstanding">Outstanding</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="sm:col-span-2">
            <mat-label>Transaction Date</mat-label>
            <input matInput [matDatepicker]="picker" [max]="today" formControlName="createdOn">
            <mat-datepicker-toggle matSuffix [for]="picker"></mat-datepicker-toggle>
            <mat-datepicker #picker></mat-datepicker>
            <mat-error>{{ err('createdOn') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="sm:col-span-2">
            <mat-label>Description</mat-label>
            <textarea matInput formControlName="description" rows="2" maxlength="250"></textarea>
            <mat-hint align="end">{{ form.value.description?.length || 0 }}/250</mat-hint>
          </mat-form-field>
        </div>
      </app-form-dialog-shell>
    </form>
`
})
export class FinanceFormDialog {
  isSubmitting = signal(false);
  today = new Date();
  err = (name: string) => formError(this.form.get(name));
  onCancel() { this.dialogRef?.close(); }

  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<FinanceFormDialog>);
  data = inject(MAT_DIALOG_DATA);

  private readonly categoryMap: Record<string, string[]> = {
    Revenue: ['Booking Payment', 'Other'],
    Expense: ['Worker Payout', 'Office Rent', 'Marketing', 'Software License', 'Other'],
  };

  get categories(): string[] {
    return this.categoryMap[this.form.get('type')?.value] ?? [];
  }

  form: FormGroup = this.fb.group({
    type: [this.data.item?.type || 'Revenue', Validators.required],
    category: [this.data.item?.category || 'Booking Payment', Validators.required],
    amount: [this.data.item?.amount ?? '', [Validators.required, Validators.min(0.01), Validators.max(10000000), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    customerName: [this.data.item?.customerName || '', [Validators.required, noBlank, Validators.minLength(2), Validators.maxLength(100)]],
    paymentMethod: [this.data.item?.paymentMethod || 'UPI', Validators.required],
    status: [this.data.item?.status || 'Paid', Validators.required],
    createdOn: [this.data.item?.createdOn ? new Date(this.data.item.createdOn) : new Date(), Validators.required],
    description: [this.data.item?.description || '', Validators.maxLength(250)],
    bookingNumber: [this.data.item?.bookingNumber || ''],
    workerName: [this.data.item?.workerName || ''],
    platformFee: [this.data.item?.platformFee || 0],
    gstAmount: [this.data.item?.gstAmount || 0],
    discountAmount: [this.data.item?.discountAmount || 0],
    workerEarning: [this.data.item?.workerEarning || 0],
    adminEarning: [this.data.item?.adminEarning || 0]
  });

  constructor() {
    this.form.get('type')!.valueChanges.subscribe((t) => {
      const allowed = this.categoryMap[t] ?? [];
      if (!allowed.includes(this.form.get('category')!.value)) {
        this.form.patchValue({ category: allowed[0] });
      }
    });
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const val = { ...this.form.getRawValue(), customerName: this.form.value.customerName.trim() };
    const r2 = (n: number) => Math.round(n * 100) / 100;
    if (val.type === 'Revenue' && val.category === 'Booking Payment') {
      val.platformFee = r2(val.amount * 0.15);
      val.gstAmount = r2(val.amount * 0.18);
      val.workerEarning = r2(val.amount * 0.67);
      val.adminEarning = r2(val.amount * 0.15);
    }
    val.createdOn = toYmd(val.createdOn);
    this.dialogRef.close(val);
  }
}
