const fs = require('fs');
let file = 'src/app/modules/amc-management/dialogs/amc-form-dialog.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';", 
  "import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';"
);
content = content.replace(
  "MatDialogModule, MatButtonModule,", 
  "MatButtonModule, FormDialogShellComponent,"
);
content = content.replace(
  "import { CommonModule } from '@angular/common';", 
  "import { CommonModule } from '@angular/common';\nimport { FormDialogShellComponent } from '../../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component';"
);

let lines = [
  "  template: " + String.fromCharCode(96),
  "    <form [formGroup]=\"form\">",
  "      <app-form-dialog-shell ",
  "        [title]=\"data.item ? 'Edit Agreement/Membership' : 'Create New Agreement/Membership'\"",
  "        [disabled]=\"form.invalid\"",
  "        (submit)=\"onSubmit()\">",
  "        ",
  "        <mat-form-field appearance=\"outline\" class=\"w-full\">",
  "          <mat-label>Customer Name</mat-label>",
  "          <input matInput formControlName=\"customerName\" placeholder=\"e.g. Ramesh Khanna\">",
  "          <mat-error *ngIf=\"form.get('customerName')?.hasError('required')\">Name is required</mat-error>",
  "        </mat-form-field>",
  "",
  "        <mat-form-field appearance=\"outline\" class=\"w-full\">",
  "          <mat-label>Agreement Type</mat-label>",
  "          <mat-select formControlName=\"type\">",
  "            <mat-option value=\"AMC\">AMC (Annual Maintenance Contract)</mat-option>",
  "            <mat-option value=\"Membership\">Membership</mat-option>",
  "          </mat-select>",
  "        </mat-form-field>",
  "",
  "        <mat-form-field appearance=\"outline\" class=\"w-full\">",
  "          <mat-label>Plan Name</mat-label>",
  "          <input matInput formControlName=\"planName\" placeholder=\"e.g. Gold AC Cover / Elite Membership\">",
  "          <mat-error *ngIf=\"form.get('planName')?.hasError('required')\">Plan Name is required</mat-error>",
  "        </mat-form-field>",
  "",
  "        <mat-form-field appearance=\"outline\" class=\"w-full\">",
  "          <mat-label>Start Date</mat-label>",
  "          <input matInput [matDatepicker]=\"startPicker\" formControlName=\"startDate\">",
  "          <mat-datepicker-toggle matSuffix [for]=\"startPicker\"></mat-datepicker-toggle>",
  "          <mat-datepicker #startPicker></mat-datepicker>",
  "          <mat-error *ngIf=\"form.get('startDate')?.hasError('required')\">Start Date is required</mat-error>",
  "        </mat-form-field>",
  "",
  "        <mat-form-field appearance=\"outline\" class=\"w-full\">",
  "          <mat-label>End Date</mat-label>",
  "          <input matInput [matDatepicker]=\"endPicker\" formControlName=\"endDate\">",
  "          <mat-datepicker-toggle matSuffix [for]=\"endPicker\"></mat-datepicker-toggle>",
  "          <mat-datepicker #endPicker></mat-datepicker>",
  "          <mat-error *ngIf=\"form.get('endDate')?.hasError('required')\">End Date is required</mat-error>",
  "        </mat-form-field>",
  "",
  "        <mat-form-field appearance=\"outline\" class=\"w-full\">",
  "          <mat-label>Amount</mat-label>",
  "          <input matInput type=\"number\" formControlName=\"amount\">",
  "          <mat-error *ngIf=\"form.get('amount')?.hasError('required')\">Amount is required</mat-error>",
  "          <mat-error *ngIf=\"form.get('amount')?.hasError('min')\">Amount must be greater than 0</mat-error>",
  "        </mat-form-field>",
  "",
  "        <div class=\"flex gap-4\">",
  "          <mat-form-field appearance=\"outline\" class=\"w-full\">",
  "            <mat-label>Status</mat-label>",
  "            <mat-select formControlName=\"status\">",
  "              <mat-option value=\"Active\">Active</mat-option>",
  "              <mat-option value=\"Expired\">Expired</mat-option>",
  "              <mat-option value=\"Renewal Due\">Renewal Due</mat-option>",
  "            </mat-select>",
  "          </mat-form-field>",
  "",
  "          <mat-form-field appearance=\"outline\" class=\"w-full\">",
  "            <mat-label>Payment Status</mat-label>",
  "            <mat-select formControlName=\"paymentStatus\">",
  "              <mat-option value=\"Paid\">Paid</mat-option>",
  "              <mat-option value=\"Pending\">Pending</mat-option>",
  "            </mat-select>",
  "          </mat-form-field>",
  "        </div>",
  "      </app-form-dialog-shell>",
  "    </form>",
  "  " + String.fromCharCode(96)
].join('\n');

content = content.replace(/template:\s*[\s\S]*?/m, lines);
fs.writeFileSync(file, content);
console.log('done');
