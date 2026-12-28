import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { ServiceChargeSheet, SaveServiceChargeSheetRequest } from '../../../../models/service-charge-sheet.model';
import { ServiceChargeSheetService } from '../../../../services/service-charge-sheet.service';
import { SubCategoryService } from '../../../../services/sub-category.service';
import { ToastService } from '../../../../services/toast.service';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

export interface ServiceChargeSheetDialogData {
  id?: string;
  sheet?: ServiceChargeSheet;
  viewOnly?: boolean;
}

@Component({
  selector: 'app-service-charge-sheet-dialog',
  standalone: true,
  imports: [MultiselectTools, CommonModule, ReactiveFormsModule, MatDialogModule, MatButtonModule, MatCheckboxModule,
    MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule],
  templateUrl: './service-charge-sheet-dialog.html',
  styleUrl: './service-charge-sheet-dialog.scss',
})
export class ServiceChargeSheetDialog implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ServiceChargeSheetService);
  private readonly subCategoryService = inject(SubCategoryService);
  private readonly toast = inject(ToastService);
  private readonly dialogRef = inject(MatDialogRef<ServiceChargeSheetDialog>);

  loading = false;
  saving = false;
  subCategories: Array<{ id: string; name: string }> = [];

  readonly form = this.fb.group({
    title: ['', Validators.required],
    subCategoryId: ['', Validators.required],
    isActive: [true],
    serviceChargeSheets: this.fb.array([]),
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: ServiceChargeSheetDialogData) {}

  get rows(): FormArray {
    return this.form.controls.serviceChargeSheets;
  }

  get isEdit(): boolean { return !!this.data.id; }
  get viewOnly(): boolean { return !!this.data.viewOnly; }

  ngOnInit(): void {
    this.loadSubCategories();
    if (this.data.viewOnly && this.data.sheet) this.applySheet(this.data.sheet);
    else if (this.data.id) this.loadSheet(this.data.id);
    else this.addRow();
  }

  addRow(row?: any): void {
    this.rows.push(this.fb.group({
      description: [row?.description ?? '', [Validators.required, Validators.maxLength(500)]],
      serviceCharge: [row?.serviceCharge ?? 0, [Validators.required, Validators.min(0)]],
      labourCharge: [row?.labourCharge ?? 0, [Validators.required, Validators.min(0)]],
      isActive: [row?.isActive ?? true],
    }));
  }

  removeRow(index: number): void {
    this.rows.removeAt(index);
  }

  submit(): void {
    if (this.viewOnly) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Please correct the highlighted fields.');
      return;
    }
    const raw = this.form.getRawValue();
    const request: SaveServiceChargeSheetRequest = {
      ...(this.data.id ? { id: this.data.id } : {}),
      title: raw.title!.trim(),
      subCategoryId: raw.subCategoryId!,
      isActive: raw.isActive ?? true,
      serviceChargeSheets: ((raw.serviceChargeSheets ?? []) as Array<{
        description: string | null;
        serviceCharge: number | null;
        labourCharge: number | null;
        isActive: boolean | null;
      }>).map(row => ({
        description: row.description!.trim(),
        serviceCharge: Number(row.serviceCharge),
        labourCharge: Number(row.labourCharge),
        isActive: row.isActive ?? true,
      })),
    };
    this.saving = true;
    const operation = this.data.id ? this.service.update(this.data.id, request) : this.service.create(request);
    operation.pipe(finalize(() => this.saving = false)).subscribe({
      next: response => {
        if (!response.succeeded) {
          this.toast.error(response.messages?.join(', ') || 'Unable to save the charge sheet.');
          return;
        }
        this.toast.success(response.messages?.join(', ') || `Service charge sheet ${this.isEdit ? 'updated' : 'created'} successfully.`);
        this.dialogRef.close(true);
      },
      error: error => this.toast.error(error.error?.messages?.join(', ') || error.message || 'Unable to save the charge sheet.'),
    });
  }

  private loadSheet(id: string): void {
    this.loading = true;
    this.service.getById(id).pipe(finalize(() => this.loading = false)).subscribe({
      next: response => {
        if (!response.succeeded || !response.data) {
          this.toast.error(response.messages?.join(', ') || 'Unable to load the charge sheet.');
          return;
        }
        this.applySheet(response.data);
      },
      error: () => this.toast.error('Unable to load the charge sheet.'),
    });
  }

  private applySheet(sheet: ServiceChargeSheet): void {
    this.form.patchValue({ title: sheet.title, subCategoryId: sheet.subCategoryId, isActive: sheet.isActive });
    this.rows.clear();
    sheet.serviceChargeSheets?.forEach(row => this.addRow(row));
    if (this.viewOnly) this.form.disable();
  }

  private loadSubCategories(): void {
    this.subCategoryService.getSubCategories(100, 1).subscribe({
      next: response => this.subCategories = (response.data?.data ?? []).map(item => ({ id: item.id, name: item.name })),
      error: () => this.toast.error('Unable to load subcategories.'),
    });
  }
}
