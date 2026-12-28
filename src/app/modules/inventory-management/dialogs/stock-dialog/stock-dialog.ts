import { Component, Inject, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { UpperCasePipe } from '@angular/common';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { getStockStatus, StockStatus } from '../../stock-status';
import { ProductService, WarehouseService } from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

export interface StockDialogData {
  stock?: any;
}

@Component({
  selector: 'app-stock-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    FormsModule, ReactiveFormsModule, UpperCasePipe, StatusBadge,
  ],
  templateUrl: './stock-dialog.html',
  styleUrl: './stock-dialog.scss',
})
export class StockDialog implements OnInit {
  private fb = inject(FormBuilder);
  private productService = inject(ProductService);
  private warehouseService = inject(WarehouseService);
  dialogRef = inject(MatDialogRef<StockDialog>);
  data: StockDialogData = inject(MAT_DIALOG_DATA);

  stockForm!: FormGroup;
  isEditMode = false;
  products: any[] = [];
  warehouses: any[] = [];

  get quantityValue(): number {
    return Math.max(0, Number(this.stockForm.get('quantity')?.value) || 0);
  }

  get reorderValue(): number {
    return Math.max(0, Number(this.stockForm.get('reorderLevel')?.value) || 0);
  }

  get previewStatus(): StockStatus {
    return getStockStatus(this.quantityValue);
  }

  get isAtReorderLevel(): boolean {
    return this.reorderValue > 0 && this.quantityValue <= this.reorderValue;
  }

  get productLabel(): string {
    const s = this.data?.stock;
    return s?.productName || s?.sparePartName || 'Product';
  }

  get partNumberLabel(): string {
    const s = this.data?.stock;
    return s?.sku || s?.sparePartNumber || '-';
  }

  get warehouseLabel(): string {
    const s = this.data?.stock;
    if (s?.warehouseName) return s.warehouseName;
    const id = this.stockForm.get('warehouseId')?.value;
    const wh = this.warehouses.find(w => w.id === id) ?? this.warehouses[0];
    return wh?.name || wh?.warehouseName || 'your warehouse';
  }

  async ngOnInit(): Promise<void> {
    this.isEditMode = !!this.data?.stock;
    this.initForm();
    await Promise.all([this.loadProducts(), this.loadWarehouses()]);
  }

  private initForm(): void {
    const s = this.data?.stock;
    this.stockForm = this.fb.group({
      warehouseId: [{ value: s?.warehouseId || null, disabled: this.isEditMode }],
      sparePartId: [{ value: s?.sparePartId || s?.productId || '', disabled: this.isEditMode }, [Validators.required]],
      quantity: [s?.quantity || 0, [Validators.required, Validators.min(0)]],
      reorderLevel: [s?.reorderLevel || 0, [Validators.required, Validators.min(0)]],
    });
  }

  async loadProducts(): Promise<void> {
    try {
      // Fetch products - backend automatically scopes this list for suppliers
      const query = QueryBuilder.create().withPage(1, 1000).build();
      await this.productService.loadAll(query);
      this.products = [...this.productService.items()];

      // An existing stock entry can reference an inactive product which is omitted
      // from dropdown APIs. Keep that product visible so edit mode has a label.
      const stock = this.data?.stock;
      const selectedId = stock?.sparePartId || stock?.productId;
      if (selectedId && !this.products.some(product => product.id === selectedId)) {
        this.products.unshift({
          id: selectedId,
          name: stock.sparePartName || stock.productName || 'Current product',
          partNumber: stock.sparePartNumber || stock.sku || '-',
        });
      }
    } catch (error) {
      console.error('Error loading products for stock:', error);
    }
  }

  async loadWarehouses(): Promise<void> {
    try {
      const query = QueryBuilder.create().withPage(1, 1000).build();
      await this.warehouseService.loadAll(query);
      this.warehouses = this.warehouseService.items();
      if (!this.isEditMode && this.warehouses.length > 0) {
        this.stockForm.patchValue({ warehouseId: this.warehouses[0].id });
      }
    } catch (error) {
      console.error('Error loading warehouses:', error);
    }
  }

  onSubmit(): void {
    if (this.stockForm.invalid) {
      return;
    }
    // Extract values (including disabled ones)
    const val = this.stockForm.getRawValue();
    this.dialogRef.close(val);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
