import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, Inject, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { CommonModule } from '@angular/common';
import { Product } from '../models/product';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

export interface ProductDialogData {
  product?: Product;
  isViewMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': 'isViewMode' },
  selector: 'app-product-dialog',
  standalone: true,
  imports: [MultiselectTools, RecordOverview,DetailHeader,
    CommonModule, MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule,
    FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './product-dialog.html',
  styleUrl: './product-dialog.scss',
})
export class ProductDialog implements OnInit {
  readonly previewFields: PreviewField[] = [
    { key: 'unitPrice', label: 'Unit price', type: 'currency', icon: 'payments' },
    { key: 'partNumber', label: 'Part number / SKU' }, { key: 'qrCode', label: 'QR code' },
    { key: 'categoryName', label: 'Service category' }, { key: 'unitOfMeasure', label: 'Unit of measure' }
  ];
  get previewValues(): Record<string, any> {
    return { ...this.data.product, categoryName: this.categories.find(c => c.id === this.data.product?.serviceCategoryId)?.name || 'Not available' };
  }
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  dialogRef = inject(MatDialogRef<ProductDialog>);
  data: ProductDialogData = inject(MAT_DIALOG_DATA);

  productForm!: FormGroup;
  isEditMode = false;
  isViewMode = false;
  categories: any[] = [];
  
  // Fake units for now
  units = ['pcs', 'kg', 'ltr', 'box', 'meter'];

  ngOnInit(): void {
    this.isEditMode = !!this.data?.product && !this.data?.isViewMode;
    this.isViewMode = !!this.data?.isViewMode;
    this.initForm();
    if (this.isViewMode) {
      this.productForm.disable();
    }
    this.loadCategories();
  }

  private loadCategories() {
    // Basic fetch to load service categories for dropdown
    this.http.post<any>(`${environment.apiUrl}/ServiceCategory/get-all`, {
      pageNumber: 1, pageSize: 100
    }).subscribe(res => {
      if (res?.data?.data) {
        this.categories = res.data.data;
      }
    });
  }

  private initForm(): void {
    this.productForm = this.fb.group({
      name: [this.data?.product?.name || '', [Validators.required, Validators.maxLength(100)]],
      partNumber: [this.data?.product?.partNumber || '', [Validators.required, Validators.maxLength(50)]],
      qrCode: [this.data?.product?.qrCode || '', [Validators.maxLength(100)]],
      serviceCategoryId: [this.data?.product?.serviceCategoryId || '', [Validators.required]],
      unitPrice: [this.data?.product?.unitPrice || 0, [Validators.required, Validators.min(0)]],
      unitOfMeasure: [this.data?.product?.unitOfMeasure || 'pcs', [Validators.required]],
      isActive: [this.data?.product?.isActive !== false]
    });
  }

  onSubmit(): void {
    if (this.isViewMode || this.productForm.invalid) {
      return;
    }
    const val = this.productForm.getRawValue();
    const result: any = {
      name: val.name,
      partNumber: val.partNumber,
      qrCode: val.qrCode,
      serviceCategoryId: val.serviceCategoryId,
      unitPrice: val.unitPrice,
      unitOfMeasure: val.unitOfMeasure,
      isActive: val.isActive
    };
    
    if (this.isEditMode) {
      result.id = this.data.product!.id;
    }
    this.dialogRef.close(result);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
