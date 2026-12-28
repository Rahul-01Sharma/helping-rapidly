import { DetailHeader } from '../../../../shared/dialogs/detail-header';
import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ServiceChargeSheet } from '../../../../models/service-charge-sheet.model';

@Component({
  host: { class: 'detail-view' },
  selector: 'app-service-charge-sheet-details-dialog',
  standalone: true,
  imports: [DetailHeader, MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './service-charge-sheet-details-dialog.html',
  styleUrl: './service-charge-sheet-details-dialog.scss',
})
export class ServiceChargeSheetDetailsDialog {
  readonly sheet = inject<{ sheet: ServiceChargeSheet }>(MAT_DIALOG_DATA).sheet;

  currency(value: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value ?? 0);
  }

  total(key: 'serviceCharge' | 'labourCharge'): number {
    return this.sheet.serviceChargeSheets.reduce((sum, row) => sum + Number(row[key] || 0), 0);
  }
}
