import { Component, inject } from '@angular/core';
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
  template: `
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
  `
})
export class SuccessDialog {
  dialogRef = inject(MatDialogRef<SuccessDialog>);
  data: SuccessDialogData = inject(MAT_DIALOG_DATA);

  close(): void {
    this.dialogRef.close(true);
  }
}