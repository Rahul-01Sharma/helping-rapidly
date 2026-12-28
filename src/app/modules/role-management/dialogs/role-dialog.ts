import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTabsModule } from '@angular/material/tabs';
import { MatExpansionModule } from '@angular/material/expansion';
import { KeyValuePipe } from '@angular/common';
import { RoleService, RoleClaimResponse } from '../../../services/role.service';

export interface RoleDialogData {
  role?: {
    id: string;
    name: string;
    description: string;
  };
  masterRoleId?: string;
  isViewMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': 'isViewMode' },
  selector: 'app-role-dialog',
  standalone: true,
  imports: [DetailHeader,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatCheckboxModule, MatTabsModule, MatExpansionModule,
    FormsModule, ReactiveFormsModule, KeyValuePipe
  ],
  templateUrl: './role-dialog.html',
  styleUrl: './role-dialog.scss',
})
export class RoleDialog implements OnInit {
  private fb = inject(FormBuilder);
  dialogRef = inject(MatDialogRef<RoleDialog>);
  data: RoleDialogData = inject(MAT_DIALOG_DATA);
  private roleService = inject(RoleService);

  roleForm!: FormGroup;
  isEditMode = false;
  isViewMode = false;
  isLoadingPermissions = false;
  groupedPermissions: { [key: string]: RoleClaimResponse[] } = {};
  allPermissionsList: RoleClaimResponse[] = [];

  newGroup = '';
  newValue = '';
  newDescription = '';

  ngOnInit(): void {
    this.isEditMode = !!this.data?.role;
    this.isViewMode = !!this.data?.isViewMode;
    this.initForm();
    this.loadPermissions();
  }

  private initForm(): void {
    this.roleForm = this.fb.group({
      name: [{ value: this.data?.role?.name || '', disabled: this.isViewMode }, [Validators.required, Validators.maxLength(50)]],
      description: [{ value: this.data?.role?.description || '', disabled: this.isViewMode }, [Validators.maxLength(250)]]
    });
  }

  loadPermissions(): void {
    const targetId = this.isEditMode ? this.data.role!.id : this.data.masterRoleId;
    if (!targetId) {
      return;
    }

    this.isLoadingPermissions = true;
    this.roleService.getRolePermissions(targetId).subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          const claims = res.data.roleClaims || [];
          if (!this.isEditMode) {
            // In create mode, we uncheck all claims from the template
            claims.forEach(c => c.selected = false);
          }
          this.allPermissionsList = claims;
          this.groupClaims(claims);
        }
        this.isLoadingPermissions = false;
      },
      error: () => {
        this.isLoadingPermissions = false;
      }
    });
  }

  groupClaims(claims: RoleClaimResponse[]): void {
    const groups: { [key: string]: RoleClaimResponse[] } = {};
    claims.forEach(c => {
      const groupName = c.group || 'General';
      if (!groups[groupName]) {
        groups[groupName] = [];
      }
      groups[groupName].push(c);
    });
    this.groupedPermissions = groups;
  }

  togglePermission(claim: RoleClaimResponse, checked: boolean): void {
    claim.selected = checked;
  }

  onSubmit(): void {
    if (this.roleForm.invalid) {
      return;
    }

    const val = this.roleForm.value;
    const selectedPermissions = this.allPermissionsList
      .filter(p => p.selected)
      .map(p => p.value);

    const result: any = {
      name: val.name,
      description: val.description,
      permissions: selectedPermissions
    };

    if (this.isEditMode) {
      result.id = this.data.role!.id;
    }

    this.dialogRef.close(result);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }

  addCustomPermission(): void {
    const rawGroup = (this.newGroup || '').trim();
    const rawValue = (this.newValue || '').trim();
    const rawDesc = (this.newDescription || '').trim();

    if (!rawGroup || !rawValue || !rawDesc) {
      alert('Please fill in all custom permission fields.');
      return;
    }

    // Format permission value: if it doesn't start with Permissions., construct it
    let permValue = rawValue;
    if (!permValue.startsWith('Permissions.')) {
      const cleanGroup = rawGroup.replace(/\s+/g, '');
      const cleanVal = permValue.replace(/\s+/g, '');
      permValue = `Permissions.${cleanGroup}.${cleanVal}`;
    }

    // Check if already exists
    const exists = this.allPermissionsList.some(p => p.value.toLowerCase() === permValue.toLowerCase());
    if (exists) {
      alert('This permission code already exists.');
      return;
    }

    const newClaim: RoleClaimResponse = {
      value: permValue,
      description: rawDesc,
      group: rawGroup,
      selected: true
    };

    this.allPermissionsList.push(newClaim);
    this.groupClaims(this.allPermissionsList);

    // Clear inputs
    this.newGroup = '';
    this.newValue = '';
    this.newDescription = '';
  }
}

