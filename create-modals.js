const fs = require('fs');
const path = require('path');

const modalsDir = path.join('src', 'app', 'shared', 'components', 'modals');
if (!fs.existsSync(modalsDir)) fs.mkdirSync(modalsDir, { recursive: true });

const baseModalContent = import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-base-modal',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, MatDialogModule],
  template: \
    <div class="flex items-start justify-between px-6 py-4 border-b border-gray-100 bg-white rounded-t-xl" [ngClass]="headerClass">
      <div class="flex items-center gap-3">
        @if (icon) {
          <div class="p-2 rounded-lg" [ngClass]="iconBgClass">
            <mat-icon [class]="iconColorClass">{{ icon }}</mat-icon>
          </div>
        }
        <div class="flex flex-col">
          <h2 mat-dialog-title class="!p-0 !m-0 text-lg font-bold text-gray-800">{{ title }}</h2>
          @if (subtitle) {
            <span class="text-xs text-gray-500 font-medium">{{ subtitle }}</span>
          }
        </div>
      </div>
      @if (showClose) {
        <button mat-icon-button type="button" (click)="close.emit()" class="text-gray-400 hover:text-gray-600 focus:outline-none">
          <mat-icon>close</mat-icon>
        </button>
      }
    </div>

    <mat-dialog-content class="!p-6 !max-h-[75vh] overflow-x-hidden custom-scrollbar bg-white" [ngClass]="contentClass">
      <ng-content></ng-content>
    </mat-dialog-content>

    @if (showFooter) {
      <mat-dialog-actions align="end" class="!px-6 !py-4 border-t border-gray-100 bg-gray-50/50 rounded-b-xl !mb-0" [ngClass]="footerClass">
        <ng-content select="[modal-footer]"></ng-content>
      </mat-dialog-actions>
    }
  \
})
export class BaseModalComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() icon = '';
  @Input() iconBgClass = 'bg-gray-50';
  @Input() iconColorClass = 'text-gray-600';
  @Input() headerClass = '';
  @Input() contentClass = '';
  @Input() footerClass = '';
  @Input() showClose = true;
  @Input() showFooter = true;
  @Output() close = new EventEmitter<void>();
}
;

fs.mkdirSync(path.join(modalsDir, 'base-modal'), { recursive: true });
fs.writeFileSync(path.join(modalsDir, 'base-modal', 'base-modal.component.ts'), baseModalContent);

console.log('Created base-modal.component.ts');
