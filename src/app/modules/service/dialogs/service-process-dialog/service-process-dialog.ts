import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ImageUploadField } from '../../../../shared/components/image-upload-field/image-upload-field';

@Component({
  selector: 'app-service-process-dialog',
  standalone: true,
  imports: [
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatCheckboxModule, ReactiveFormsModule, ImageUploadField
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit' : 'Add' }} Process Step</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Step Title</mat-label>
          <input matInput formControlName="title" placeholder="e.g. Inspection">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="3" placeholder="Step description..."></textarea>
        </mat-form-field>

        <app-image-upload-field
          formControlName="imageUrl"
          label="Step Image (optional)"
          prefix="service-process"
          (uploadingChange)="uploading.set($event)">
        </app-image-upload-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Step Order</mat-label>
          <input matInput type="number" formControlName="displayOrder">
        </mat-form-field>

        <div class="checkbox-group">
          <mat-checkbox formControlName="isActive">Is Active</mat-checkbox>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" (click)="onSubmit()" [disabled]="form.invalid || uploading()">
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
export class ServiceProcessDialog {
  private dialogRef = inject(MatDialogRef<ServiceProcessDialog>);
  private data = inject(MAT_DIALOG_DATA);
  private fb = inject(FormBuilder);

  isEdit = !!this.data?.process;
  serviceId = this.data?.serviceId;
  uploading = signal(false);

  form: FormGroup = this.fb.group({
    serviceId: [this.serviceId, Validators.required],
    title: [this.data?.process?.title || '', Validators.required],
    description: [this.data?.process?.description || '', Validators.required],
    imageUrl: [this.data?.process?.imageUrl || ''],
    displayOrder: [this.data?.process?.displayOrder ?? this.data?.process?.stepNumber ?? 0, Validators.required],
    isActive: [this.data?.process ? this.data.process.isActive : true]
  });

  onSubmit(): void {
    if (this.form.valid && !this.uploading()) {
      this.dialogRef.close(this.form.value);
    }
  }
}
