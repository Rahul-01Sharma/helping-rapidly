const fs = require('fs');
const b = String.fromCharCode(96);

const baseTs = \import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-base-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: \\\
    <div class="flex flex-col h-full max-h-[90vh]">
      <!-- Header -->
      <div class="flex justify-between items-center px-6 py-4 border-b border-gray-100 shrink-0">
        <div>
          <h2 mat-dialog-title class="!m-0 !p-0 text-xl font-bold text-gray-800">{{ title }}</h2>
          <p *ngIf="subtitle" class="text-sm text-gray-500 mt-1">{{ subtitle }}</p>
        </div>
        <button *ngIf="showClose" mat-icon-button type="button" (click)="closeDialog()" class="text-gray-400 hover:text-gray-800 transition-colors">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <!-- Content -->
      <mat-dialog-content class="flex-1 overflow-y-auto !px-6 !py-4 custom-scrollbar" [ngClass]="contentClass">
        <ng-content></ng-content>
      </mat-dialog-content>

      <!-- Footer -->
      <mat-dialog-actions *ngIf="showFooter" align="end" class="!px-6 !py-4 border-t border-gray-100 shrink-0 !mb-0">
        <ng-content select="[dialog-footer]"></ng-content>
        
        <!-- Default Footer -->
        <ng-container *ngIf="useDefaultFooter">
          <button mat-button type="button" (click)="closeDialog()" [disabled]="isLoading">{{ cancelText }}</button>
          <button mat-raised-button [color]="submitColor" (click)="submit.emit()" [disabled]="disabled || isLoading">
            <mat-spinner *ngIf="isLoading" diameter="20" class="mr-2 inline-block"></mat-spinner>
            {{ submitText }}
          </button>
        </ng-container>
      </mat-dialog-actions>
    </div>
  \\\
})
export class BaseDialogComponent {
  @Input() title: string = '';
  @Input() subtitle: string = '';
  @Input() showClose: boolean = true;
  @Input() showFooter: boolean = true;
  @Input() contentClass: string = '';
  
  @Input() useDefaultFooter: boolean = false;
  @Input() submitText: string = 'Save';
  @Input() cancelText: string = 'Cancel';
  @Input() submitColor: 'primary' | 'accent' | 'warn' = 'primary';
  @Input() isLoading: boolean = false;
  @Input() disabled: boolean = false;

  @Output() submit = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  private dialogRef = inject(MatDialogRef);

  closeDialog() {
    this.cancel.emit();
    this.dialogRef.close();
  }
}
\;

const formShellTs = \import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseDialogComponent } from '../base-dialog/base-dialog.component';

@Component({
  selector: 'app-form-dialog-shell',
  standalone: true,
  imports: [CommonModule, BaseDialogComponent],
  template: \\\
    <app-base-dialog 
      [title]="title" 
      [subtitle]="subtitle"
      [useDefaultFooter]="true"
      [submitText]="submitText"
      [cancelText]="cancelText"
      [submitColor]="submitColor"
      [isLoading]="isLoading"
      [disabled]="disabled"
      (submit)="submit.emit()"
      (cancel)="cancel.emit()">
      <div class="flex flex-col gap-4 py-2 min-w-[360px] md:min-w-[500px]">
        <ng-content></ng-content>
      </div>
    </app-base-dialog>
  \\\
})
export class FormDialogShellComponent {
  @Input() title: string = '';
  @Input() subtitle: string = '';
  @Input() submitText: string = 'Save';
  @Input() cancelText: string = 'Cancel';
  @Input() submitColor: 'primary' | 'accent' | 'warn' = 'primary';
  @Input() isLoading: boolean = false;
  @Input() disabled: boolean = false;

  @Output() submit = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
}
\;

fs.writeFileSync('src/app/shared/dialogs/base-dialog/base-dialog.component.ts', baseTs.replace(/\\\\\/g, b));
fs.writeFileSync('src/app/shared/dialogs/form-dialog-shell/form-dialog-shell.component.ts', formShellTs.replace(/\\\\\/g, b));
