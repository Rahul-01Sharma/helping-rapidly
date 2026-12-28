import { Component, inject } from '@angular/core';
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
  template: `
    <app-base-dialog 
      [title]="data.title" 
      [useDefaultFooter]="true"
      submitText="Delete"
      cancelText="Cancel"
      submitColor="warn"
      [disabled]="!!data.requireConfirmation && !confirmed"
      (submit)="onDelete()">
      
      <div class="flex flex-col text-center py-4">
        <div class="rounded-full p-4 mb-4 mx-auto" [ngClass]="data.softDelete ? 'bg-orange-100' : 'bg-red-100'">
          <mat-icon class="scale-150" [ngClass]="data.softDelete ? 'text-orange-600' : 'text-red-600'">
            {{ data.softDelete ? 'archive' : 'delete_forever' }}
          </mat-icon>
        </div>
        <p class="text-lg font-semibold text-gray-800 mb-2">{{ data.message }}</p>
        <p *ngIf="data.itemName" class="text-md text-gray-700 font-medium mb-4">\"{{ data.itemName }}\"</p>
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
  `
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
