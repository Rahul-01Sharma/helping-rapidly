import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';

@Component({
  selector: 'app-service-faq-dialog',
  standalone: true,
  imports: [
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatCheckboxModule, ReactiveFormsModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit' : 'Add' }} FAQ</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Question</mat-label>
          <input matInput formControlName="question" placeholder="e.g. Do I need to provide tools?">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Answer</mat-label>
          <textarea matInput formControlName="answer" rows="4" placeholder="e.g. No, our professionals bring their own tools."></textarea>
        </mat-form-field>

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
      min-width: 450px;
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
export class ServiceFaqDialog {
  private dialogRef = inject(MatDialogRef<ServiceFaqDialog>);
  private data = inject(MAT_DIALOG_DATA);
  private fb = inject(FormBuilder);

  isEdit = !!this.data?.faq;
  serviceId = this.data?.serviceId;

  form: FormGroup = this.fb.group({
    serviceId: [this.serviceId, Validators.required],
    question: [this.data?.faq?.question || '', Validators.required],
    answer: [this.data?.faq?.answer || '', Validators.required],
    displayOrder: [this.data?.faq?.displayOrder || 0, Validators.required],
    isActive: [this.data?.faq ? this.data.faq.isActive : true]
  });

  onSubmit(): void {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    }
  }
}
