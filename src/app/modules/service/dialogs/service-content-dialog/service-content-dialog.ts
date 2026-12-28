import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import { ImageUploadField } from '../../../../shared/components/image-upload-field/image-upload-field';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

/** Backend ServiceContentType, sent by name. Labels match the customer app's section headings. */
export const SERVICE_CONTENT_TYPES = [
  { value: 'Highlight', label: 'About / Highlight' },
  { value: 'Inclusion', label: "What's Included" },
  { value: 'Exclusion', label: 'Not Included' },
  { value: 'Requirement', label: 'What We Will Need From You' },
  { value: 'Note', label: 'Please Note' },
  { value: 'Brand', label: 'Brand We Service' },
];

/** The API returns the type name, but older records or payloads may carry the numeric value. */
export function toContentTypeName(type: string | number | null | undefined): string {
  if (typeof type === 'number') return SERVICE_CONTENT_TYPES[type - 1]?.value ?? 'Highlight';
  return type || 'Highlight';
}

@Component({
  selector: 'app-service-content-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatCheckboxModule, MatSelectModule, ReactiveFormsModule, ImageUploadField
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit' : 'Add' }} Content</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Content Type</mat-label>
          <mat-select formControlName="contentType">
            <app-multiselect-tools label="Content Type" />
            @for (type of contentTypes; track type.value) {
              <mat-option [value]="type.value">{{ type.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>{{ form.value.contentType === 'Brand' ? 'Brand Name' : 'Content Title' }}</mat-label>
          <input matInput formControlName="title" placeholder="e.g. Overview">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="4" placeholder="Description..."></textarea>
        </mat-form-field>

        <app-image-upload-field
          formControlName="iconUrl"
          [label]="form.value.contentType === 'Brand' ? 'Brand Logo' : 'Image / Icon (optional)'"
          prefix="service-content"
          (uploadingChange)="uploading.set($event)">
        </app-image-upload-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Display Order</mat-label>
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
export class ServiceContentDialog {
  private dialogRef = inject(MatDialogRef<ServiceContentDialog>);
  private data = inject(MAT_DIALOG_DATA);
  private fb = inject(FormBuilder);

  isEdit = !!this.data?.content;
  serviceId = this.data?.serviceId;
  contentTypes = SERVICE_CONTENT_TYPES;
  uploading = signal(false);

  form: FormGroup = this.fb.group({
    id: [this.data?.content?.id || undefined],
    serviceId: [this.serviceId, Validators.required],
    contentType: [toContentTypeName(this.data?.content?.contentType), Validators.required],
    title: [this.data?.content?.title || '', Validators.required],
    // Optional: brands and "what we need" tiles only show a name and an image.
    description: [this.data?.content?.description || ''],
    iconUrl: [this.data?.content?.iconUrl || this.data?.content?.imageUrl || ''],
    displayOrder: [this.data?.content?.displayOrder || 0, Validators.required],
    isActive: [this.data?.content ? this.data.content.isActive : true]
  });

  onSubmit(): void {
    if (this.form.valid && !this.uploading()) {
      this.dialogRef.close(this.form.value);
    }
  }
}