import { Component, Inject, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ServiceCatalogService } from '../../../../services/service-catalog.service';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

export interface ProductDialogData {
  product?: any;
}

@Component({
  selector: 'app-product-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule,
    FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './product-dialog.html',
  styleUrl: './product-dialog.scss',
})
export class ProductDialog implements OnInit {
  private fb = inject(FormBuilder);
  private catalogService = inject(ServiceCatalogService);
  dialogRef = inject(MatDialogRef<ProductDialog>);
  data: ProductDialogData = inject(MAT_DIALOG_DATA);

  productForm!: FormGroup;
  isEditMode = false;
  categories: any[] = [];

  async ngOnInit(): Promise<void> {
    this.isEditMode = !!this.data?.product;
    this.initForm();
    await this.loadCategories();
  }

  private initForm(): void {
    const p = this.data?.product;
    this.productForm = this.fb.group({
      name: [p?.name || '', [Validators.required, Validators.maxLength(100)]],
      partNumber: [p?.partNumber || '', [Validators.required, Validators.maxLength(50)]],
      qrCode: [p?.qrCode || '', [Validators.maxLength(100)]],
      serviceCategoryId: [p?.serviceCategoryId || null, [Validators.required]],
      unitPrice: [p?.unitPrice || 0, [Validators.required, Validators.min(0)]],
      unitOfMeasure: [p?.unitOfMeasure || 'pcs', [Validators.required, Validators.maxLength(20)]],
      isActive: [p?.isActive !== false],
    });
  }

  async loadCategories(): Promise<void> {
    try {
      const response = await this.catalogService.getCategories();
      if (response && (response as any).data && Array.isArray((response as any).data.data)) {
        this.categories = (response as any).data.data;
      } else if (response && (response as any).data && Array.isArray((response as any).data)) {
        this.categories = (response as any).data;
      } else if (response && Array.isArray(response)) {
        this.categories = response;
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  }

  onSubmit(): void {
    if (this.productForm.invalid) {
      return;
    }
    const val = this.productForm.value;
    if (this.isEditMode) {
      val.id = this.data.product.id;
    }
    this.dialogRef.close(val);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
