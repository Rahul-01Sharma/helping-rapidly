import { Component, inject } from '@angular/core';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MultiselectTools } from '../../components/multiselect-tools';

export interface FormDialogField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'email' | 'tel' | 'select' | 'textarea';
  options?: { label: string; value: any }[];
  required?: boolean;
  placeholder?: string;
}

export interface FormDialogData {
  title: string;
  fields: FormDialogField[];
  values: Record<string, any>;
  submitText?: string;
}

@Component({
  selector: 'app-form-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './form-dialog.html',
  styleUrl: './form-dialog.scss',
})
export class FormDialog {
  dialogRef = inject(MatDialogRef<FormDialog>);
  data: FormDialogData = inject(MAT_DIALOG_DATA);
  formValues: Record<string, any> = { ...this.data.values };

  onSave(): void {
    this.dialogRef.close(this.formValues);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
