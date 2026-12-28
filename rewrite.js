const fs = require('fs');

const confirmTs = \import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { BaseDialogComponent } from '../base-dialog/base-dialog.component';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: 'primary' | 'warn' | 'accent';
  icon?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, BaseDialogComponent, MatIconModule],
  template: \\\
    <app-base-dialog 
      [title]="data.title" 
      [useDefaultFooter]="true"
      [submitText]="data.confirmText || 'Confirm'"
      [cancelText]="data.cancelText || 'Cancel'"
      [submitColor]="data.confirmColor || 'primary'"
      (submit)="onConfirm()">
      
      <div class="flex flex-col items-center text-center py-4">
        <div *ngIf="data.icon" class="rounded-full p-4 mb-4 bg-gray-100">
          <mat-icon class="scale-150 text-gray-600">{{ data.icon }}</mat-icon>
        </div>
        <p class="text-lg text-gray-800">{{ data.message }}</p>
      </div>
    </app-base-dialog>
  \\\
})
export class ConfirmDialog {
  dialogRef = inject(MatDialogRef<ConfirmDialog>);
  data: ConfirmDialogData = inject(MAT_DIALOG_DATA);

  onConfirm(): void {
    this.dialogRef.close(true);
  }
}
\;

const deleteTs = \import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { BaseDialogComponent } from '../base-dialog/base-dialog.component';

export interface DeleteDialogData {
  title: string;
  message: string;
  itemName?: string;
  requireConfirmation?: boolean;
  confirmationLabel?: string;
  allowDeactivateOption?: boolean;
  deactivateLabel?: string;
  softDelete?: boolean;
}

export interface DeleteDialogResult {
  deactivateOnly: boolean;
}

@Component({
  selector: 'app-delete-dialog',
  standalone: true,
  imports: [CommonModule, BaseDialogComponent, MatIconModule, MatCheckboxModule, FormsModule],
  template: \\\
    <app-base-dialog 
      [title]="data.title" 
      [useDefaultFooter]="true"
      submitText="Delete"
      cancelText="Cancel"
      submitColor="warn"
      [disabled]="data.requireConfirmation && !confirmed"
      (submit)="onDelete()">
      
      <div class="flex flex-col text-center py-4">
        <div class="rounded-full p-4 mb-4 mx-auto" [ngClass]="data.softDelete ? 'bg-orange-100' : 'bg-red-100'">
          <mat-icon class="scale-150" [ngClass]="data.softDelete ? 'text-orange-600' : 'text-red-600'">
            {{ data.softDelete ? 'archive' : 'delete_forever' }}
          </mat-icon>
        </div>
        <p class="text-lg font-semibold text-gray-800 mb-2">{{ data.message }}</p>
        <p *ngIf="data.itemName" class="text-md text-gray-700 font-medium mb-4">\\"{{ data.itemName }}\\"</p>
        <p *ngIf="!data.softDelete" class="text-sm text-red-500 font-semibold uppercase tracking-wide">This action cannot be undone.</p>
        
        <div class="flex flex-col gap-3 mt-6 text-left">
          <div *ngIf="data.requireConfirmation" class="bg-gray-50 p-3 rounded-lg border border-gray-200">
            <mat-checkbox [(ngModel)]="confirmed" color="warn">
              {{ data.confirmationLabel || 'I understand that this will permanently delete the record.' }}
            </mat-checkbox>
          </div>
          
          <div *ngIf="data.allowDeactivateOption" class="bg-blue-50 p-3 rounded-lg border border-blue-100">
            <mat-checkbox [(ngModel)]="deactivateInstead" color="primary">
              {{ data.deactivateLabel || 'Deactivate instead of deleting' }}
            </mat-checkbox>
          </div>
        </div>
      </div>
    </app-base-dialog>
  \\\
})
export class DeleteDialog {
  dialogRef = inject(MatDialogRef<DeleteDialog>);
  data: DeleteDialogData = inject(MAT_DIALOG_DATA);
  confirmed = false;
  deactivateInstead = false;

  onDelete(): void {
    this.dialogRef.close({ deactivateOnly: this.deactivateInstead } satisfies DeleteDialogResult);
  }
}
\;

const successTs = \import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { BaseDialogComponent } from '../base-dialog/base-dialog.component';

export interface SuccessDialogData {
  title: string;
  message: string;
  icon?: string;
  buttonText?: string;
}

@Component({
  selector: 'app-success-dialog',
  standalone: true,
  imports: [CommonModule, BaseDialogComponent, MatIconModule, MatButtonModule],
  template: \\\
    <app-base-dialog 
      [title]="data.title" 
      [showFooter]="true">
      
      <div class="flex flex-col items-center text-center py-4">
        <div class="rounded-full p-4 mb-4 bg-green-100">
          <mat-icon class="scale-150 text-green-600">{{ data.icon || 'check_circle' }}</mat-icon>
        </div>
        <p class="text-lg font-semibold text-gray-800">{{ data.message }}</p>
      </div>

      <div dialog-footer class="flex justify-center w-full">
        <button mat-raised-button color="primary" (click)="close()">
          {{ data.buttonText || 'Okay' }}
        </button>
      </div>
    </app-base-dialog>
  \\\
})
export class SuccessDialog {
  dialogRef = inject(MatDialogRef<SuccessDialog>);
  data: SuccessDialogData = inject(MAT_DIALOG_DATA);

  close(): void {
    this.dialogRef.close(true);
  }
}
\;

fs.writeFileSync('src/app/shared/dialogs/confirm-dialog/confirm-dialog.ts', confirmTs);
fs.writeFileSync('src/app/shared/dialogs/delete-dialog/delete-dialog.ts', deleteTs);
fs.writeFileSync('src/app/shared/dialogs/success-dialog/success-dialog.ts', successTs);

// Also fix amc-form-dialog import path
let amcFile = 'src/app/modules/amc-management/dialogs/amc-form-dialog.ts';
let amcContent = fs.readFileSync(amcFile, 'utf8');
amcContent = amcContent.replace(
  "../../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component", 
  "../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component"
);
fs.writeFileSync(amcFile, amcContent);

console.log('done');
