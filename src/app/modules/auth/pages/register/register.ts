import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../../core/auth/auth.service';
import { UserService, RoleResponse } from '../../../../services/user.service';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    MultiselectTools,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule,
    MatSelectModule, MatCheckboxModule, MatProgressSpinnerModule,
    FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private userService = inject(UserService);
  private router = inject(Router);

  registerForm!: FormGroup;
  isLoading = signal(false);
  errorMessage = signal('');
  hidePassword = signal(true);
  roles = signal<RoleResponse[]>([]);

  availablePermissions = [
    { value: 'Permissions.Users.View', label: 'View Users' },
    { value: 'Permissions.Users.Manage', label: 'Manage Users' },
    { value: 'Permissions.Workers.View', label: 'View Workers' },
    { value: 'Permissions.Workers.Manage', label: 'Manage Workers' },
    { value: 'Permissions.Bookings.View', label: 'View Bookings' },
    { value: 'Permissions.Bookings.Manage', label: 'Manage Bookings' },
    { value: 'Permissions.Finance.View', label: 'View Finance' },
    { value: 'Permissions.Finance.Manage', label: 'Manage Finance' },
    { value: 'Permissions.Reports.View', label: 'View Reports' },
  ];

  selectedPermissions = new Set<string>();

  ngOnInit(): void {
    this.initForm();
    this.loadRoles();
  }

  private initForm(): void {
    this.registerForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(50)]],
      lastName: ['', [Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email]],
      phoneNumber: ['', [Validators.pattern('^[0-9+() -]*$')]],
      roleId: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(8)]]
    });
  }

  loadRoles(): void {
    this.userService.getRoles().subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.roles.set(res.data);
          // Set default role if available
          const supervisorRole = res.data.find(r => r.name === 'AreaSupervisor');
          if (supervisorRole) {
            this.registerForm.patchValue({ roleId: supervisorRole.id });
          } else if (res.data.length > 0) {
            this.registerForm.patchValue({ roleId: res.data[0].id });
          }
        }
      },
      error: () => {
        // Fallback roles if API fails
        this.roles.set([
          { id: '00000000-0000-0000-0000-000000000000', name: 'AreaSupervisor', description: 'Area Supervisor' },
          { id: '00000000-0000-0000-0000-000000000000', name: 'OperationsHead', description: 'Operations Head' }
        ]);
        this.registerForm.patchValue({ roleId: '00000000-0000-0000-0000-000000000000' });
      }
    });
  }

  togglePermission(perm: string): void {
    if (this.selectedPermissions.has(perm)) {
      this.selectedPermissions.delete(perm);
    } else {
      this.selectedPermissions.add(perm);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.registerForm.invalid) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const val = this.registerForm.value;
    const selectedRole = this.roles().find(r => r.id === val.roleId);

    const isValidGuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    const payload = {
      firstName: val.firstName,
      lastName: val.lastName,
      email: val.email,
      phoneNumber: val.phoneNumber,
      password: val.password,
      roleId: isValidGuid(val.roleId) ? val.roleId : null,
      roleName: selectedRole ? selectedRole.name : '',
      permissions: Array.from(this.selectedPermissions)
    };

    try {
      const res = await this.auth.register(payload);
      if (res.succeeded) {
        // Registration initiated, redirect to OTP verification screen passing email in state
        this.router.navigate(['/auth/verify-email'], { state: { email: val.email } });
      } else {
        this.errorMessage.set(res.messages?.join(', ') || 'Registration failed.');
      }
    } catch (err: any) {
      this.errorMessage.set(err.error?.messages?.join(', ') || err.message || 'Error occurred during registration.');
    } finally {
      this.isLoading.set(false);
    }
  }

  onLoginRedirect(): void {
    this.router.navigate(['/auth/login']);
  }
}
