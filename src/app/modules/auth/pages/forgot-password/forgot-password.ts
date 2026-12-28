import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, FormsModule,
  ],
  templateUrl: './forgot-password.html',
  styleUrl: '../login/login.scss',
})
export class ForgotPassword {
  private http = inject(HttpClient);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  email = '';
  otp = '';
  newPassword = '';
  
  step = signal<1 | 2 | 3>(1);
  isLoading = signal(false);
  errorMessage = signal('');

  async requestOtp(): Promise<void> {
    if (!this.email) {
      this.errorMessage.set('Please enter your email address');
      return;
    }
    this.isLoading.set(true);
    this.errorMessage.set('');
    try {
            // Mock API call
      await new Promise(resolve => setTimeout(resolve, 800));
      this.step.set(2);
      this.snackBar.open('Reset code sent to your email', 'Close', { duration: 3000 });
    } catch (err: any) {
      this.errorMessage.set(err.error?.message || 'Failed to send reset code');
    } finally {
      this.isLoading.set(false);
    }
  }

  async verifyOtp(): Promise<void> {
    if (!this.otp) {
      this.errorMessage.set('Please enter the reset code');
      return;
    }
    this.isLoading.set(true);
    this.errorMessage.set('');
    try {
            // Mock API call
      await new Promise(resolve => setTimeout(resolve, 800));
      if (this.otp !== '123456') throw new Error('Invalid mock OTP. Use 123456');
      this.step.set(3);
    } catch (err: any) {
      this.errorMessage.set(err.message || err.error?.message || 'Invalid reset code');
    } finally {
      this.isLoading.set(false);
    }
  }

  async resetPassword(): Promise<void> {
    if (!this.newPassword) {
      this.errorMessage.set('Please enter a new password');
      return;
    }
    this.isLoading.set(true);
    this.errorMessage.set('');
    try {
      // The backend expects ConfirmPassword to match NewPassword
            // Mock API call
      await new Promise(resolve => setTimeout(resolve, 800));
      this.snackBar.open('Password reset successful', 'Login', { duration: 3000 });
      this.router.navigate(['/auth/login']);
    } catch (err: any) {
      this.errorMessage.set(err.error?.message || 'Failed to reset password');
    } finally {
      this.isLoading.set(false);
    }
  }

  backToLogin(): void {
    this.router.navigate(['/auth/login']);
  }
}


