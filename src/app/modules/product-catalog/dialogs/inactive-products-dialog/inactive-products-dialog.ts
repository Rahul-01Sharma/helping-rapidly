import { Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ProductCatalogService } from '../../services/product-catalog';
import { ToastService } from '../../../../services/toast.service';

export interface InactiveProductsDialogData {
  products: any[];
  resolveImageUrl: (url: string | null | undefined) => string;
}

@Component({
  selector: 'app-inactive-products-dialog',
  standalone: true,
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatTooltipModule],
  templateUrl: './inactive-products-dialog.html',
  styleUrl: './inactive-products-dialog.scss',
})
export class InactiveProductsDialog {
  private data = inject<InactiveProductsDialogData>(MAT_DIALOG_DATA);
  private service = inject(ProductCatalogService);
  private toast = inject(ToastService);
  private dialogRef = inject(MatDialogRef<InactiveProductsDialog, boolean>);

  products = signal<any[]>(this.data.products);
  search = signal('');
  activatingIds = signal<Set<string>>(new Set());
  brokenImages = signal<Set<string>>(new Set());

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.products();
    return this.products().filter((p) =>
      ['name', 'partNumber', 'qrCode', 'serviceCategoryName'].some((key) =>
        String(p[key] ?? '').toLowerCase().includes(q),
      ),
    );
  });

  /** True once at least one product was activated, so the page can refresh on close. */
  private changed = false;

  imageUrl(product: any): string {
    return this.brokenImages().has(product.id) ? '' : this.data.resolveImageUrl(product.imageUrl);
  }

  onImageError(id: string): void {
    this.brokenImages.update((s) => new Set(s).add(id));
  }

  isActivating(id: string): boolean {
    return this.activatingIds().has(id);
  }

  activate(product: any): void {
    if (this.isActivating(product.id)) return;
    this.activatingIds.update((s) => new Set(s).add(product.id));

    // The update endpoint replaces all editable fields, so send the product as-is with isActive flipped.
    this.service
      .updateProduct({
        id: product.id,
        name: product.name,
        partNumber: product.partNumber,
        qrCode: product.qrCode,
        serviceCategoryId: product.serviceCategoryId,
        unitPrice: product.unitPrice,
        unitOfMeasure: product.unitOfMeasure,
        isActive: true,
      })
      .subscribe({
        next: (res) => {
          this.stopActivating(product.id);
          if (res.succeeded) {
            this.changed = true;
            this.products.update((list) => list.filter((p) => p.id !== product.id));
            this.toast.success(`${product.name} is active again.`);
          } else {
            this.toast.error(res.messages?.join(', ') || 'Failed to activate product.');
          }
        },
        error: (err) => {
          this.stopActivating(product.id);
          this.toast.error(err.error?.messages?.join(', ') || 'Failed to activate product.');
        },
      });
  }

  private stopActivating(id: string): void {
    this.activatingIds.update((s) => {
      const next = new Set(s);
      next.delete(id);
      return next;
    });
  }

  close(): void {
    this.dialogRef.close(this.changed);
  }
}
