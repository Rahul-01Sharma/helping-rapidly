import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import { CustomerApiService } from '../../../../services/customer-api.service';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-service-review-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatCheckboxModule, MatSelectModule, ReactiveFormsModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit' : 'Add' }} Review</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Customer</mat-label>
          <mat-select formControlName="customerId" placeholder="Select Customer">
            <app-multiselect-tools label="Customer" />
            @for (customer of customers(); track customer.id) {
              <mat-option [value]="customer.id">
                {{ customer.firstName || '' }} {{ customer.lastName || '' }} ({{ customer.email || customer.phoneNumber || customer.id }})
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Rating (1-5)</mat-label>
          <input matInput type="number" formControlName="rating" min="1" max="5">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Review Text</mat-label>
          <textarea matInput formControlName="reviewText" rows="4" placeholder="Review comment..."></textarea>
        </mat-form-field>

        <div class="checkbox-group">
          <mat-checkbox formControlName="isActive">Is Active</mat-checkbox>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" (click)="onSubmit()" [disabled]="form.invalid || isLoadingCustomers()">
        {{ isEdit ? 'Update' : 'Create' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding-top: 8px;
      min-width: min(450px, 100%);
    }
    .full-width {
      width: 100%;
    }
    .checkbox-group {
      display: flex;
      gap: 16px;
    }
  `]
})
export class ServiceReviewDialog implements OnInit {
  private dialogRef = inject(MatDialogRef<ServiceReviewDialog>);
  private data = inject(MAT_DIALOG_DATA);
  private fb = inject(FormBuilder);
  private customerApiService = inject(CustomerApiService);

  isEdit = !!this.data?.review;
  serviceId = this.data?.serviceId;

  customers = signal<any[]>([]);
  isLoadingCustomers = signal(false);

  form: FormGroup = this.fb.group({
    serviceId: [this.serviceId, Validators.required],
    customerId: [this.data?.review?.customerId || '', Validators.required],
    rating: [this.data?.review?.rating || 5, [Validators.required, Validators.min(1), Validators.max(5)]],
    reviewText: [this.data?.review?.reviewText || '', Validators.required],
    isActive: [this.data?.review ? this.data.review.isActive : true]
  });

  ngOnInit(): void {
    this.loadCustomers();
  }

  private async loadCustomers(): Promise<void> {
    this.isLoadingCustomers.set(true);
    try {
      const query = QueryBuilder.create().withPage(1, 1000).build();
      await this.customerApiService.loadAll(query);
      this.customers.set(this.customerApiService.items());
    } catch (err) {
      console.error('Failed to load customers', err);
    } finally {
      this.isLoadingCustomers.set(false);
    }
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    }
  }
}
