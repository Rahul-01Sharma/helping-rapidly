import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { FormDialogShellComponent } from '../../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-coupon-form-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    CommonModule, 
    ReactiveFormsModule, 
    MatFormFieldModule, 
    MatInputModule, 
    MatSelectModule, 
    MatDatepickerModule,
    MatNativeDateModule,
    FormDialogShellComponent
  ],
  template: `
    <app-form-dialog-shell
      [title]="isEdit ? 'Edit Coupon' : 'Add Coupon'"
      (submit)="onSubmit()"
      (cancel)="onCancel()">
      
      <form [formGroup]="form" class="flex flex-col gap-4">
        <div class="grid grid-cols-2 gap-4">
          <mat-form-field appearance="outline">
            <mat-label>Name</mat-label>
            <input matInput formControlName="name" placeholder="Coupon Name">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Code</mat-label>
            <input matInput formControlName="code" placeholder="Coupon Code">
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="3"></textarea>
        </mat-form-field>

        <div class="grid grid-cols-2 gap-4">
          <mat-form-field appearance="outline">
            <mat-label>Discount Type</mat-label>
            <mat-select formControlName="discountType">
              <app-multiselect-tools label="Discount Type" />
              <mat-option value="Percentage">Percentage</mat-option>
              <mat-option value="FixedAmount">Fixed</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Discount Value</mat-label>
            <input matInput type="number" formControlName="discountValue">
          </mat-form-field>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <mat-form-field appearance="outline">
            <mat-label>Max Discount (optional)</mat-label>
            <input matInput type="number" formControlName="maximumDiscount">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Min Order (optional)</mat-label>
            <input matInput type="number" formControlName="minimumOrderAmount">
          </mat-form-field>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <mat-form-field appearance="outline">
            <mat-label>Start Date</mat-label>
            <input matInput [matDatepicker]="startPicker" formControlName="startDate">
            <mat-datepicker-toggle matSuffix [for]="startPicker"></mat-datepicker-toggle>
            <mat-datepicker #startPicker></mat-datepicker>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>End Date</mat-label>
            <input matInput [matDatepicker]="endPicker" formControlName="endDate">
            <mat-datepicker-toggle matSuffix [for]="endPicker"></mat-datepicker-toggle>
            <mat-datepicker #endPicker></mat-datepicker>
          </mat-form-field>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <mat-form-field appearance="outline">
            <mat-label>Usage Limit (optional)</mat-label>
            <input matInput type="number" formControlName="usageLimit">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Per Customer Limit (optional)</mat-label>
            <input matInput type="number" formControlName="perCustomerLimit">
          </mat-form-field>
        </div>
      </form>
    </app-form-dialog-shell>
  `
})
export class CouponFormDialog implements OnInit {
  dialogRef = inject(MatDialogRef<CouponFormDialog>);
  data = inject(MAT_DIALOG_DATA);
  fb = inject(FormBuilder);
  
  form: FormGroup;
  isEdit = false;

  constructor() {
    this.form = this.fb.group({
      name: ['', Validators.required],
      code: ['', Validators.required],
      description: [''],
      discountType: ['Percentage', Validators.required],
      discountValue: [0, [Validators.required, Validators.min(0)]],
      maximumDiscount: [null],
      minimumOrderAmount: [null],
      startDate: [new Date(), Validators.required],
      endDate: [new Date(), Validators.required],
      usageLimit: [null],
      perCustomerLimit: [null],
    });
  }

  ngOnInit() {
    if (this.data && this.data.coupon) {
      this.isEdit = true;
      this.form.patchValue(this.data.coupon);
    }
  }

  onSubmit() {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    } else {
      this.form.markAllAsTouched();
    }
  }

  onCancel() {
    this.dialogRef.close();
  }
}

