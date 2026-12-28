import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseDialogComponent } from '../base-dialog/base-dialog.component';

@Component({
  selector: 'app-form-dialog-shell',
  standalone: true,
  imports: [CommonModule, BaseDialogComponent],
  template: `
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
      <div class="flex flex-col gap-4 py-2">
        <ng-content></ng-content>
      </div>
    </app-base-dialog>
  `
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




