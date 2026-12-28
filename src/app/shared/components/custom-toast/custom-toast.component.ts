import {
  animate,
  keyframes,
  state,
  style,
  transition,
  trigger,
} from '@angular/animations';
import { Component } from '@angular/core';
import { Toast, ToastrService, ToastPackage } from 'ngx-toastr';
import { CommonModule } from '@angular/common';

@Component({
  selector: '[custom-toast-component]',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './custom-toast.component.html',
  styleUrls: ['./custom-toast.component.scss'],
  animations: [
    trigger('flyInOut', [
      state('inactive', style({ opacity: 0 })),
      state('active', style({ opacity: 1 })),
      state('removed', style({ opacity: 0 })),
      transition(
        'inactive => active',
        animate(
          '250ms cubic-bezier(0.2, 0.8, 0.2, 1)',
          keyframes([
            style({
              opacity: 0,
              transform: 'translateX(24px)',
              offset: 0,
            }),
            style({
              opacity: 1,
              transform: 'translateX(0)',
              offset: 1,
            }),
          ])
        )
      ),
      transition(
        'active => removed',
        animate(
          '250ms cubic-bezier(0.2, 0.8, 0.2, 1)',
          keyframes([
            style({
              opacity: 1,
              transform: 'translateX(0)',
              offset: 0,
            }),
            style({
              opacity: 0,
              transform: 'translateX(16px)',
              offset: 1,
            }),
          ])
        )
      ),
    ]),
  ],
})
export class CustomToastComponent extends Toast {
  // Switch styles depending on the type of toast
  get toastType() {
    return this.toastPackage.toastType;
  }

  // Set the default title based on toast type if not provided
  get displayTitle() {
    const t = this.title();
    if (t) return t;

    switch (this.toastPackage.toastType) {
      case 'toast-success':
        return 'Success';
      case 'toast-error':
        return 'Error';
      case 'toast-warning':
        return 'Warning';
      case 'toast-info':
        return 'Information';
      default:
        return 'Notification';
    }
  }

  action(event: Event) {
    event.stopPropagation();
    this.toastPackage.triggerAction();
    return false;
  }
}
