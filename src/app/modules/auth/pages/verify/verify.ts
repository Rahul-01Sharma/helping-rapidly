import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
  selector: 'app-verify',
  standalone: true,
  imports: [
    MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './verify.html',
  styleUrl: './verify.scss',
})
export class Verify implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  verifyForm!: FormGroup;
  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  email = '';

  ngOnInit(): void {
    // Attempt to retrieve email from history state
    const currentNav = this.router.getCurrentNavigation();
    this.email = window.history.state?.email || '';
    
    this.verifyForm = this.fb.group({
      email: [this.email, [Validators.required, Validators.email]],
      otp: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]]
    });
  }

  async onSubmit(): Promise<void> {
    if (this.verifyForm.invalid) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const val = this.verifyForm.value;

    try {
      const res = await this.auth.verifyEmail(val.email, parseInt(val.otp, 10));
      if (res.succeeded) {
        this.successMessage.set('Email verified successfully! Redirecting to login...');
        setTimeout(() => {
          this.router.navigate(['/auth/login']);
        }, 2000);
      } else {
        this.errorMessage.set(res.messages?.join(', ') || 'Verification failed.');
      }
    } catch (err: any) {
      this.errorMessage.set(err.error?.messages?.join(', ') || err.message || 'Error occurred during verification.');
    } finally {
      this.isLoading.set(false);
    }
  }

  onBackToLogin(): void {
    this.router.navigate(['/auth/login']);
  }
}
