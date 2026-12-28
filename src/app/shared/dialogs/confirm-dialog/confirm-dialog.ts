import { Component, inject } from '@angular/core';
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
  template: `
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
  `
})
export class ConfirmDialog {
  dialogRef = inject(MatDialogRef<ConfirmDialog>);
  data: ConfirmDialogData = inject(MAT_DIALOG_DATA);

  onConfirm(): void {
    this.dialogRef.close(true);
  }
}