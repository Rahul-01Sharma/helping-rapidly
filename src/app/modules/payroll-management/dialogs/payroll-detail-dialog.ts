import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';
import { StatusColorUtil } from '../../../shared/utils/status-color.util';

@Component({
  host: { class: 'detail-view' },
  selector: 'app-payroll-detail-dialog',
  standalone: true,
  imports: [RecordOverview, DetailHeader, CommonModule, MatDialogModule, MatButtonModule],
  template: `
    <div class="p-4">
      <h2 mat-dialog-title class="!m-0 !px-0 !pb-4 text-xl font-bold text-primary-700 border-b border-gray-100">
        Earning Details
      </h2>
      <mat-dialog-content class="!px-0 !py-4 min-w-[360px] max-w-[500px]">
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2">
            <span class="text-xs text-gray-400 font-semibold uppercase block">Worker Name</span>
            <span class="text-base font-bold text-gray-800">{{ data.item.workerName }}</span>
          </div>
          <div>
            <span class="text-xs text-gray-400 font-semibold uppercase block">Earning Type</span>
            <span class="text-sm font-medium text-gray-800">{{ getEarningTypeLabel(data.item.earningType) }}</span>
          </div>
          <div>
            <span class="text-xs text-gray-400 font-semibold uppercase block">Earning Date</span>
            <span class="text-sm font-medium text-gray-800">{{ data.item.earningDate ? (data.item.earningDate | date:'mediumDate') : '—' }}</span>
          </div>
          <div>
            <span class="text-xs text-gray-400 font-semibold uppercase block">Payment Status</span>
            <span class="inline-block text-xs font-bold px-2 py-0.5 rounded mt-1" [ngClass]="StatusColorUtil.getBadge(getPaymentStatusLabel(data.item.paymentStatus))">
              {{ getPaymentStatusLabel(data.item.paymentStatus) }}
            </span>
          </div>
        </div>
        <app-record-overview [heading]="data.item.employeeName || 'Payroll overview'" section="Payroll overview" icon="badge" [status]="data.item.status || ''" [description]="data.item.description || ''" [values]="data.item" [fields]="previewFields" />

        <div class="mt-6 border-t border-gray-100 pt-4">
          <h4 class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Breakdown</h4>
          <div class="bg-gray-50 border border-gray-100 p-4 rounded-lg flex flex-col gap-2.5">
            <div class="flex justify-between text-sm border-b border-gray-200 pb-2.5 mb-1">
              <span class="text-gray-600">Description:</span>
              <span class="font-medium text-slate-800">{{ data.item.description || 'N/A' }}</span>
            </div>
            <div class="flex justify-between text-sm mt-1">
              <span class="text-primary-700 font-bold text-base">Amount Credited:</span>
              <span class="font-extrabold text-primary-800 text-lg">?{{ data.item.amount | number:'1.2-2' }}</span>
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
export class PayrollDetailDialog {
  readonly previewFields: PreviewField[] = [{"key":"baseSalary","label":"Base salary","type":"currency"},{"key":"allowances","label":"Allowances (+)","type":"currency"},{"key":"deductions","label":"Deductions (âˆ’)","type":"currency"},{"key":"netSalary","label":"Net salary credited","type":"currency"},{"key":"role","label":"Designation / role"},{"key":"month","label":"Pay period"}];
  data = inject(MAT_DIALOG_DATA);
  StatusColorUtil = StatusColorUtil;

  getEarningTypeLabel(type: number): string {
    switch(type) {
      case 0: return 'Job';
      case 1: return 'Incentive';
      case 2: return 'Penalty';
      case 3: return 'Bonus';
      case 4: return 'Referral';
      default: return 'Unknown';
    }
  }

  getPaymentStatusLabel(status: number): string {
    switch(status) {
      case 0: return 'Pending';
      case 1: return 'Paid';
      case 2: return 'Failed';
      case 3: return 'Refunded';
      case 4: return 'PartiallyRefunded';
      default: return 'Unknown';
    }
  }
}

