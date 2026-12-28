import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';

@Component({
  host: { class: 'detail-view' },
  selector: 'app-finance-detail-dialog',
  standalone: true,
  imports: [RecordOverview, DetailHeader, CommonModule, MatDialogModule, MatButtonModule],
  template: `
    <div class="p-4">
      <app-detail-header title="Transaction details" section="finance management" />
      <mat-dialog-content class="!px-0 !py-4 min-w-[360px] max-w-[500px]">
        <app-record-overview [heading]="data.item.customerName || 'Transaction overview'" section="Transaction overview" icon="payments" [status]="data.item.status || ''" [description]="data.item.description || ''" [values]="data.item" [fields]="previewFields" />

        <!-- Financial Breakdown for booking revenues -->
        <div class="mt-4 border-t border-gray-100 pt-4" *ngIf="data.item.category === 'Booking Payment' && data.item.type === 'Revenue'">
          <h4 class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Revenue Breakdown</h4>
          <div class="bg-gray-50 border border-gray-100 p-3 rounded-lg flex flex-col gap-2">
            <div class="flex justify-between text-xs">
              <span class="text-gray-500">Platform Fee (15%):</span>
              <span class="font-medium text-gray-800">₹{{ data.item.platformFee | number:'1.2-2' }}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-gray-500">GST (18%):</span>
              <span class="font-medium text-gray-800">₹{{ data.item.gstAmount | number:'1.2-2' }}</span>
            </div>
            <div class="flex justify-between text-xs border-t border-gray-200 pt-2 mt-1">
              <span class="text-gray-700 dark:text-gray-300 font-semibold">Worker Share (67%):</span>
              <span class="font-bold text-gray-900 dark:text-gray-100">₹{{ data.item.workerEarning | number:'1.2-2' }}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-gray-700 dark:text-gray-300 font-semibold">Platform Earnings (15%):</span>
              <span class="font-bold text-gray-900 dark:text-gray-100">₹{{ data.item.adminEarning | number:'1.2-2' }}</span>
            </div>
          </div>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end" class="!px-0 !pb-0 pt-2 border-t border-gray-100">
<span class="record-preview-note">Read-only preview</span>
        <button mat-button mat-dialog-close>Close</button>
      </mat-dialog-actions>
    </div>
  `
})
export class FinanceDetailDialog {
  readonly previewFields: PreviewField[] = [{"key":"amount","label":"Amount","type":"currency"},{"key":"id","label":"Transaction ID"},{"key":"type","label":"Type"},{"key":"category","label":"Category"},{"key":"createdOn","label":"Date","type":"date"},{"key":"paymentMethod","label":"Payment method"},{"key":"bookingNumber","label":"Booking number"}];
  data = inject(MAT_DIALOG_DATA);

}


