import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';

@Component({
  selector: 'app-service-variant-dialog',
  standalone: true,
  imports: [
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatCheckboxModule, ReactiveFormsModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit' : 'Add' }} Variant</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Variant Name</mat-label>
          <input matInput formControlName="name" placeholder="e.g. 1 Ton">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Base Price (₹)</mat-label>
          <input matInput type="number" formControlName="basePrice">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Selling Price (₹)</mat-label>
          <input matInput type="number" formControlName="sellingPrice">
        </mat-form-field>

        <div class="checkbox-group">
          <mat-checkbox formControlName="isActive">Is Active</mat-checkbox>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" (click)="onSubmit()" [disabled]="form.invalid">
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
      min-width: min(400px, 100%);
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
export class ServiceVariantDialog {
  private dialogRef = inject(MatDialogRef<ServiceVariantDialog>);
  private data = inject(MAT_DIALOG_DATA);
  private fb = inject(FormBuilder);

  isEdit = !!this.data?.variant;
  serviceId = this.data?.serviceId;

  form: FormGroup = this.fb.group({
    id: [this.data?.variant?.id || null],
    serviceId: [this.serviceId, Validators.required],
    name: [this.data?.variant?.name || '', Validators.required],
    basePrice: [this.data?.variant?.basePrice || 0, [Validators.required, Validators.min(0)]],
    sellingPrice: [this.data?.variant?.sellingPrice || 0, [Validators.required, Validators.min(0)]],
    isActive: [this.data?.variant ? this.data.variant.isActive : true]
  });

  onSubmit(): void {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    }
  }
}
