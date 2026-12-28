import { Injectable, inject } from '@angular/core';
import { ToastrService } from 'ngx-toastr';

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private toastr = inject(ToastrService);

  success(message: string, title?: string) {
    this.toastr.success(message, title || 'Success', { timeOut: 3500 });
  }

  error(message: string, title?: string) {
    // Clear any existing toasts immediately before showing a new error
    // This perfectly prevents the HTTP interceptor and the component from showing double error toasts
    // The component's specific error message will visually overwrite the interceptor's generic one instantly.
    this.toastr.clear();
    this.toastr.error(message, title || 'Error', { timeOut: 5000 });
  }

  warning(message: string, title?: string) {
    this.toastr.warning(message, title || 'Warning', { timeOut: 4000 });
  }

  info(message: string, title?: string) {
    this.toastr.info(message, title || 'Information', { timeOut: 3500 });
  }
}
