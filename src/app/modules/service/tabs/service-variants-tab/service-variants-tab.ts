import { ToastService } from '../../../../services/toast.service';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { Component, input, signal, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { ServiceVariantService } from '../../../../services/service-variant.service';
import { ServiceVariantDialog } from '../../dialogs/service-variant-dialog/service-variant-dialog';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-service-variants-tab',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTable],
  template: `
    <div class="tab-header">
      <h3 class="tab-title">Variants</h3>
      <button mat-raised-button color="primary" (click)="onAddVariant()">
        <mat-icon>add</mat-icon> Add Variant
      </button>
    </div>

    <app-data-table 
      [data]="data()" 
      [columns]="columns"
      [totalItems]="data().length"
      [isLoading]="isLoading()"
      [actions]="['edit', 'delete']"
      (editItem)="onEditVariant($event)"
      (deleteItem)="onDeleteVariant($event)">
    </app-data-table>
  `,
  styles: [`
    .tab-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .tab-title {
      font-size: 1.1rem;
      font-weight: 600;
      margin: 0;
    }
  `]
})
export class ServiceVariantsTabComponent implements OnInit {
  private toast = inject(ToastService);
  serviceId = input.required<string>();
  private variantService = inject(ServiceVariantService);
  private dialog = inject(MatDialog);

  isLoading = signal(false);
  data = signal<any[]>([]);

  columns: TableColumn[] = [
    { columnDef: 'name', header: 'Variant Name', cell: (r: any) => r.name },
    { columnDef: 'basePrice', header: 'Base Price', cell: (r: any) => `₹${r.basePrice || 0}` },
    { columnDef: 'sellingPrice', header: 'Selling Price', cell: (r: any) => `₹${r.sellingPrice || 0}` },
    { columnDef: 'status', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive') },
  ];

  ngOnInit(): void {
    this.loadVariants();
  }

  loadVariants(): void {
    this.isLoading.set(true);
    this.variantService.getAll(100, 1, { serviceId: this.serviceId() }).subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.data.set(res.data.data || res.data);
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load variants', err);
        this.isLoading.set(false);
      }
    });
  }

  onAddVariant(): void {
    const dialogRef = this.dialog.open(ServiceVariantDialog, {
      width: '500px',
      data: { serviceId: this.serviceId() }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.variantService.create(result).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadVariants(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onEditVariant(row: any): void {
    const dialogRef = this.dialog.open(ServiceVariantDialog, {
      width: '500px',
      data: { serviceId: this.serviceId(), variant: row }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.variantService.update(row.id, result).subscribe({
          next: (res) => {
            if (res.succeeded) { this.loadVariants(); this.toast.success('Record saved successfully.'); }
            else this.toast.error(res.messages?.join(', ') || 'Error');
          },
          error: (err) => console.error(err)
        });
      }
    });
  }

  onDeleteVariant(row: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Delete Variant',
        message: `Delete this variant?`,
        itemName: ``
      }
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
      this.variantService.delete(row.id).subscribe(() => { this.loadVariants(); this.toast.success('Record deleted successfully.'); });
    }
    });
  }
}
