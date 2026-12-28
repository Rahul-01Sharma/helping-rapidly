import { Component, signal, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormDialogShellComponent } from '../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { CommonModule } from '@angular/common';
import { WorkerApiService } from '../../../services/api-services';
import { QueryBuilder } from '../../../core/api/query-builder';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-payroll-form-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    CommonModule, ReactiveFormsModule, FormDialogShellComponent, MatButtonModule,
    MatInputModule, MatSelectModule, MatDatepickerModule, MatFormFieldModule
  ],
  template: `
    <form [formGroup]="form">
      <app-form-dialog-shell 
        [title]="data.item ? 'Edit Earning Record' : 'Add Worker Earning'"
        [disabled]="form.invalid || isSubmitting()"
        [isLoading]="isSubmitting()"
        cancelText="Cancel"
        (submit)="onSubmit()"
        (cancel)="onCancel()">
        
        <div class="flex flex-col gap-4">
          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Worker</mat-label>
            <mat-select formControlName="workerId">
              <app-multiselect-tools label="Worker" />
              <mat-option *ngFor="let worker of workers()" [value]="worker.id">
                {{ worker.firstName }} {{ worker.lastName }} ({{ worker.workerCode }})
              </mat-option>
            </mat-select>
            <mat-error *ngIf="form.get('workerId')?.hasError('required')">Worker is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Earning Type</mat-label>
            <mat-select formControlName="earningType">
              <app-multiselect-tools label="Earning Type" />
              <mat-option [value]="0">Job</mat-option>
              <mat-option [value]="1">Incentive</mat-option>
              <mat-option [value]="2">Penalty</mat-option>
              <mat-option [value]="3">Bonus</mat-option>
              <mat-option [value]="4">Referral</mat-option>
            </mat-select>
            <mat-error *ngIf="form.get('earningType')?.hasError('required')">Earning Type is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Amount (?)</mat-label>
            <input matInput type="number" formControlName="amount">
            <mat-error *ngIf="form.get('amount')?.hasError('required')">Amount is required</mat-error>
            <mat-error *ngIf="form.get('amount')?.hasError('min')">Amount must be greater than zero</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Description</mat-label>
            <input matInput formControlName="description" placeholder="e.g. Performance Bonus">
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Payment Status</mat-label>
            <mat-select formControlName="paymentStatus">
              <app-multiselect-tools label="Payment Status" />
              <mat-option [value]="0">Pending</mat-option>
              <mat-option [value]="1">Paid</mat-option>
              <mat-option [value]="2">Failed</mat-option>
              <mat-option [value]="3">Refunded</mat-option>
              <mat-option [value]="4">Partially Refunded</mat-option>
            </mat-select>
            <mat-error *ngIf="form.get('paymentStatus')?.hasError('required')">Status is required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Earning Date</mat-label>
            <input matInput [matDatepicker]="picker" formControlName="earningDate">
            <mat-datepicker-toggle matSuffix [for]="picker"></mat-datepicker-toggle>
            <mat-datepicker #picker></mat-datepicker>
            <mat-error *ngIf="form.get('earningDate')?.hasError('required')">Date is required</mat-error>
          </mat-form-field>
        </div>
      </app-form-dialog-shell>
    </form>
  `
})
export class PayrollFormDialog implements OnInit {
  isSubmitting = signal(false);
  workers = signal<any[]>([]);

  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<PayrollFormDialog>);
  private workerService = inject(WorkerApiService);
  data = inject(MAT_DIALOG_DATA);

  form: FormGroup = this.fb.group({
    workerId: [this.data.item?.workerId || '', Validators.required],
    earningType: [this.data.item?.earningType != null ? this.data.item.earningType : 0, Validators.required],
    amount: [this.data.item?.amount || '', [Validators.required, Validators.min(0.01)]],
    description: [this.data.item?.description || ''],
    paymentStatus: [this.data.item?.paymentStatus != null ? this.data.item.paymentStatus : 0, Validators.required],
    earningDate: [this.data.item?.earningDate ? new Date(this.data.item.earningDate) : new Date(), Validators.required]
  });

  ngOnInit() {
    this.loadWorkers();
  }

  async loadWorkers() {
    const builder = QueryBuilder.create().withPage(1, 100);
    await this.workerService.loadAll(builder.build());
    this.workers.set(this.workerService.items());
  }

  onCancel() { this.dialogRef.close(); }

  onSubmit() {
    if (this.form.valid) {
      const val = this.form.value;
      if (val.earningDate) {
        val.earningDate = new Date(val.earningDate).toISOString();
      }
      this.dialogRef.close(val);
    }
  }
}

