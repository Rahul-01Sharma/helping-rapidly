import { DatePipe } from '@angular/common';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { UserService, RoleResponse } from '../../../services/user.service';
import { EmployeeProfileService } from '../../../services/employee-profile.service';
import { FileService } from '../../../services/file.service';
import { ServiceCategoryService } from '../../../services/service-category.service';
import { WorkerSkillService } from '../../../services/worker-skill.service';
import { ClusterService } from '../../../services/cluster.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { EmployeeClusterAssignment } from '../../../models/cluster.model';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

export interface UserDialogData {
  user?: {
    id: string;
    firstName: string;
    lastName?: string;
    email: string;
    phoneNumber?: string;
    roleName: string;
    isActive: boolean;
    workerCode?: string;
    aadhaarNumber?: string;
    panNumber?: string;
    bankAccountNumber?: string;
    bankIfscCode?: string;
    primaryServiceCategoryId?: string;
    workerSkillId?: string;
    clusterAssignments?: EmployeeClusterAssignment[];
  };
  isViewMode?: boolean;
  isWorkerMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': 'isViewMode' },
  selector: 'app-user-dialog',
  standalone: true,
  imports: [MultiselectTools, DatePipe, DetailHeader,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule,
    MatTabsModule, MatDatepickerModule, MatNativeDateModule,
    FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './user-dialog.html',
  styleUrl: './user-dialog.scss',
})
export class UserDialog implements OnInit {
  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;
  onAvatarClick() {
    if (!this.data.isViewMode && this.fileInputRef) {
      this.fileInputRef.nativeElement.click();
    }
  }
  departments = signal<any[]>([]);
  maxDate = new Date();
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  dialogRef = inject(MatDialogRef<UserDialog>);
  data: UserDialogData = inject(MAT_DIALOG_DATA);
  private userService = inject(UserService);
  private employeeProfileService = inject(EmployeeProfileService);
  private fileService = inject(FileService);
  private clusterService = inject(ClusterService);

  userForm!: FormGroup;
  isEditMode = false;
  isViewMode = false;
  hidePassword = true;
  showPersonalTab = signal(false);
  profilePreview = signal<string | null>(null);
  imageUploadError = signal('');

  roles: RoleResponse[] = [];
  employeeProfile: any = null;
  clusters: any[] = [];
  assignmentError = signal('');

  private serviceCategoryService = inject(ServiceCategoryService);
  private workerSkillService = inject(WorkerSkillService);
  serviceCategories = signal<any[]>([]);
  workerSkills = signal<any[]>([]);
  showWorkerTab = signal(false);

  assignmentsLoading = signal(false);

  get previewRoleName(): string { return this.roles.find(r => r.id === this.userForm.get('roleId')?.value)?.name || 'Not available'; }
  previewLabel(key: string): string {
    const labels: Record<string, Record<string, string>> = {
      employeeType: { 1: 'Admin', 2: 'Manager', 3: 'Staff', 4: 'Support' },
      employmentStatus: { 1: 'Active', 2: 'Inactive', 3: 'Terminated', 4: 'On Leave' },
      gender: { 0: 'Male', 1: 'Female', 2: 'Other' }
    };
    return labels[key]?.[String(this.userForm.get(key)?.value)] || '—';
  }
  numberOnly(event: KeyboardEvent): boolean {
    const charCode = (event.which) ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault();
      return false;
    }
    return true;
  }

  ngOnInit(): void {
    this.loadDepartments();
    this.isEditMode = !!this.data?.user && !this.data?.isViewMode;
    this.isViewMode = !!this.data?.isViewMode;
    this.initForm();
    this.loadRoles();
    this.serviceCategoryService.getAllCategoryOptions().subscribe({
      next: (res) => this.serviceCategories.set(res)
    });

    this.loadClusters();
    if (this.data?.user?.id) this.loadAssignments((this.data.user as any).userId || this.data.user.id);
    if (this.isViewMode) {
      this.userForm.disable();
    }
  }

  get assignments(): FormArray { return this.userForm.get('clusterAssignments') as FormArray; }

  loadClusters(): void {
    // The backend scopes this list to clusters the logged-in user is actually
    // authorized for (all clusters for SuperAdmin/global access, only assigned
    // clusters + descendants otherwise) - never every cluster in the database.
    this.clusterService.getAll().subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.clusters = res.data.data || [];
          this.expandAll(true);
          // If the logged-in user only has one permitted cluster, pre-fill a new
          // employee's assignment with it instead of forcing a manual pick from a
          // single-option dropdown.
          if (!this.isEditMode && this.clusters.length === 1 && this.assignments.length === 0) {
            this.addAssignment({
              clusterId: this.clusters[0].id,
              isPrimary: true,
              includeDescendants: true,
            });
          }
        }
      }
    });
  }

  private loadAssignments(userId: string): void {
    this.assignmentsLoading.set(true);
    this.clusterService.getEmployeeAssignments(userId).subscribe({
      next: (assignments) => {
        this.assignments.clear();
        assignments.filter((item) => item.isActive !== false).forEach((item) => this.addAssignment(item));
        this.assignmentsLoading.set(false);
      },
      error: () => {
        this.assignmentsLoading.set(false);
        this.assignmentError.set('Could not load cluster assignments. Saving is disabled to prevent replacing them.');
      },
    });
  }

  addAssignment(item?: EmployeeClusterAssignment): void { this.assignmentError.set('');
    this.assignments.push(this.fb.group({
      clusterId: [item?.clusterId || '', Validators.required],
      isPrimary: [item?.isPrimary ?? this.assignments.length === 0],
      includeDescendants: [item?.includeDescendants ?? true],
    }));
  }

  removeAssignment(index: number): void { this.assignmentError.set(''); this.assignments.removeAt(index); }

  setPrimary(index: number): void {
    this.assignments.controls.forEach((control, position) =>
      control.get('isPrimary')?.setValue(position === index),
    );
  }

  // ---------- Cluster tree ----------

  private expandedIds = signal<Set<string>>(new Set());

  private get clusterById(): Map<string, any> {
    return new Map(this.clusters.map((c) => [c.id, c]));
  }

  /** Children keyed by parent id. */
  private get childrenByParent(): Map<string | null, any[]> {
    const byId = this.clusterById;
    const map = new Map<string | null, any[]>();
    for (const c of this.clusters.filter((x) => x.isActive !== false)) {
      const parent = c.parentClusterId && byId.has(c.parentClusterId) ? c.parentClusterId : null;
      map.set(parent, [...(map.get(parent) ?? []), c]);
    }
    for (const list of map.values()) list.sort((a, b) => (this.typeRank(a.clusterType) - this.typeRank(b.clusterType)) || a.name.localeCompare(b.name));
    return map;
  }

  /** The selected cluster and its sub-clusters, flattened for display (respects expand state). */
  structureRows(rootId: string): { node: any; depth: number; hasChildren: boolean; expanded: boolean }[] {
    const root = this.clusterById.get(rootId);
    if (!root) return [];
    const children = this.childrenByParent;
    const rows: { node: any; depth: number; hasChildren: boolean; expanded: boolean }[] = [];
    const walk = (node: any, depth: number) => {
      const kids = children.get(node.id) ?? [];
      const expanded = this.expandedIds().has(node.id);
      rows.push({ node, depth, hasChildren: kids.length > 0, expanded });
      if (expanded) kids.forEach((kid) => walk(kid, depth + 1));
    };
    walk(root, 0);
    return rows;
  }

  private subtreeIds(rootId: string): string[] {
    const children = this.childrenByParent;
    const ids: string[] = [];
    const walk = (id: string) => {
      ids.push(id);
      (children.get(id) ?? []).forEach((kid) => walk(kid.id));
    };
    walk(rootId);
    return ids;
  }

  hasSubClusters(rootId: string): boolean {
    return (this.childrenByParent.get(rootId) ?? []).length > 0;
  }

  subClusterCount(rootId: string): number {
    return this.subtreeIds(rootId).length - 1;
  }

  /** True when every branch under the selected cluster is open. */
  isStructureExpanded(rootId: string): boolean {
    const children = this.childrenByParent;
    return this.subtreeIds(rootId)
      .filter((id) => (children.get(id) ?? []).length > 0)
      .every((id) => this.expandedIds().has(id));
  }

  toggleStructure(rootId: string): void {
    const expand = !this.isStructureExpanded(rootId);
    this.expandedIds.update((s) => {
      const next = new Set(s);
      this.subtreeIds(rootId).forEach((id) => (expand ? next.add(id) : next.delete(id)));
      return next;
    });
  }

  toggleExpand(id: string): void {
    this.expandedIds.update((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  expandAll(expand: boolean): void {
    this.expandedIds.set(expand ? new Set(this.clusters.map((c) => c.id)) : new Set());
  }

  private assignmentIndex(clusterId: string): number {
    return this.assignments.controls.findIndex((c) => c.get('clusterId')?.value === clusterId);
  }

  /** Name of an assigned ancestor whose "include sub-clusters" already grants access, if any. */
  coveredBy(clusterId: string): string | null {
    const byId = this.clusterById;
    let parentId = byId.get(clusterId)?.parentClusterId;
    const seen = new Set<string>();
    while (parentId && byId.has(parentId) && !seen.has(parentId)) {
      seen.add(parentId);
      const index = this.assignmentIndex(parentId);
      if (index >= 0 && this.assignments.at(index).get('includeDescendants')?.value) return byId.get(parentId).name;
      parentId = byId.get(parentId).parentClusterId;
    }
    return null;
  }

  removeAssignmentAt(index: number): void {
    const wasPrimary = this.assignments.at(index).get('isPrimary')?.value;
    this.removeAssignment(index);
    if (wasPrimary && this.assignments.length) this.setPrimary(0);
  }

  clusterName(clusterId: string): string {
    return this.clusterById.get(clusterId)?.name ?? 'Unknown cluster';
  }

  clusterParentName(clusterId: string): string | null {
    const cluster = this.clusterById.get(clusterId);
    return cluster?.parentClusterName || this.clusterById.get(cluster?.parentClusterId)?.name || null;
  }

  /** The API may send the cluster type as a number or as the enum name. */
  private typeRank(type: unknown): number {
    const names = ['Headquarter', 'Cluster', 'SubCluster'];
    const rank = typeof type === 'number' ? type : names.indexOf(String(type));
    return rank < 0 ? 9 : rank;
  }

  clusterTypeLabel(clusterId: string): string {
    return ['HQ', 'Cluster', 'Sub-cluster'][this.typeRank(this.clusterById.get(clusterId)?.clusterType)] ?? '';
  }

  clusterOptions(index: number): any[] {
    const selected = new Set(this.assignments.controls
      .filter((_, position) => position !== index)
      .map((control) => control.get('clusterId')?.value));
    return this.clusters.filter((cluster) => cluster.isActive !== false && !selected.has(cluster.id));
  }

  loadDepartments(): void {
    this.http.get<any>(`${environment.apiUrl}/api/Department`).subscribe({
      next: (res) => {
        if (res && res.succeeded) {
          this.departments.set(res.data || []);
        }
      },
      error: (err) => console.error('Failed to load departments', err)
    });
  }

  loadRoles(): void {
    this.userService.getRoles().subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.roles = res.data;
          
          let defaultRoleId = '';
          if (this.data?.user?.roleName) {
            const matchedRole = this.roles.find(r => r.name.toLowerCase() === this.data.user?.roleName.toLowerCase());
            if (matchedRole) {
              defaultRoleId = matchedRole.id;
            }
          } else {
            const supervisorRole = this.roles.find(r => r.name === 'AreaSupervisor');
            if (supervisorRole) {
              defaultRoleId = supervisorRole.id;
            } else if (this.roles.length > 0) {
              defaultRoleId = this.roles[0].id;
            }
          }
          this.userForm.patchValue({
              dateOfBirth: this.employeeProfile.dateOfBirth, roleId: defaultRoleId });
          this.checkRoleTabVisibility(defaultRoleId);
        }
      }
    });
  }

  private initForm(): void {
    this.userForm = this.fb.group({
      // Section 1: General Details (ApplicationUser)
      firstName: [this.data?.user?.firstName || '', [Validators.required, Validators.maxLength(50)]],
      lastName: [this.data?.user?.lastName || '', [Validators.maxLength(50)]],
      email: [this.data?.user?.email || '', [Validators.required, Validators.email]],
      phoneNumber: [this.data?.user?.phoneNumber || '', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      roleId: ['', [Validators.required]],
      isActive: [this.data?.user?.isActive !== false],
      password: ['', this.isEditMode ? [] : [Validators.required, Validators.minLength(6)]],
      clusterAssignments: this.fb.array([]),

      // Section 2: Personal Details (EmployeeProfile)
      employeeCode: ['', [Validators.maxLength(20)]],
      departmentId: [''],
      designation: ['', [Validators.maxLength(100)]],
      employeeType: [3], // default to Staff
      employmentStatus: [1], // default to Active
      dateOfBirth: [null],
      gender: [0],

        // Worker Details
        workerCode: [this.data?.user?.workerCode || ''],
        aadhaarNumber: [this.data?.user?.aadhaarNumber || ''],
        panNumber: [this.data?.user?.panNumber || ''],
        bankAccountNumber: [this.data?.user?.bankAccountNumber || ''],
        bankIfscCode: [this.data?.user?.bankIfscCode || ''],
        primaryServiceCategoryId: [this.data?.user?.primaryServiceCategoryId || ''],
        workerSkillId: [this.data?.user?.workerSkillId || ''],

      profileImageUrl: ['']
    });

    this.userForm.get('roleId')?.valueChanges.subscribe(roleId => {
      this.checkRoleTabVisibility(roleId);
    });
  }

  private checkRoleTabVisibility(roleId: string): void {
    const selectedRole = this.roles.find(r => r.id === roleId);
    if (!selectedRole) {
      this.showPersonalTab.set(false);
      this.updateEmployeeValidators(false);
      return;
    }

    const roleNameLower = selectedRole.name.toLowerCase();
    const isEmp = !['customer', 'worker'].includes(roleNameLower);
    this.showPersonalTab.set(isEmp);
    this.updateEmployeeValidators(isEmp);

    // If edit or view mode and role is employee, fetch profile
    if (isEmp && (this.isEditMode || this.isViewMode) && this.data.user?.id && !this.employeeProfile) {
      this.employeeProfileService.getProfiles(1, 1, { userId: (this.data.user as any).userId || this.data.user.id }).subscribe({
        next: (res) => {
          if (res.succeeded && res.data?.data?.length > 0) {
            this.employeeProfile = res.data.data[0];
            this.profilePreview.set(this.employeeProfile.profileImageUrl);
            this.userForm.patchValue({
              employeeCode: this.employeeProfile.employeeCode,
              departmentId: this.employeeProfile.departmentId,
              designation: this.employeeProfile.designation,
              employeeType: this.employeeProfile.employeeType,
              employmentStatus: this.employeeProfile.employmentStatus,
              dateOfBirth: this.employeeProfile.dateOfBirth ? new Date(this.employeeProfile.dateOfBirth).toISOString().split('T')[0] : null,
              gender: this.employeeProfile.gender,
              profileImageUrl: this.employeeProfile.profileImageUrl
            });
          }
        }
      });
    }
  }

  private updateEmployeeValidators(isEmp: boolean): void {
    const employeeCodeControl = this.userForm.get('employeeCode');
    if (isEmp) {
      employeeCodeControl?.setValidators([Validators.required, Validators.maxLength(20)]);
    } else {
      employeeCodeControl?.clearValidators();
    }
    employeeCodeControl?.updateValueAndValidity();
  }

  onImageUpload(e: Event): void {
    const input = e.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];

    this.imageUploadError.set('');
    if (file.size > 5 * 1024 * 1024) {
      this.imageUploadError.set('Image must be 5 MB or smaller.');
      input.value = '';
      return;
    }

    this.fileService.uploadFile(file, 'profile-images').subscribe({
      next: (res) => {
        if (res.success && res.url) {
          this.profilePreview.set(res.url);
          this.userForm.patchValue({ profileImageUrl: res.url });
        }
      }
    });
  }

  onSubmit(): void {
    if (this.assignmentsLoading() || this.assignmentError()) return;
    this.assignmentError.set('');
    const assignments = this.assignments.getRawValue() as EmployeeClusterAssignment[];
    const ids = assignments.map((assignment) => assignment.clusterId);
    if (new Set(ids).size !== ids.length || assignments.filter((assignment) => assignment.isPrimary).length > 1) {
      this.assignmentError.set('Choose distinct clusters and at most one primary assignment.');
      return;
    }
    const role = this.roles.find((entry) => entry.id === this.userForm.get('roleId')?.value);
    if (!['SuperAdmin', 'Customer', 'Worker'].includes(role?.name || '') && assignments.length === 0) {
      this.assignmentError.set('Assign at least one cluster to this employee.'); alert('Validation Error: Please go to the Clusters tab and assign at least one cluster to this employee before saving.');
      return;
    }
    if (this.userForm.invalid) {
      return;
    }
    const val = this.userForm.value;
    const selectedRole = this.roles.find(r => r.id === val.roleId);
    const roleName = selectedRole ? selectedRole.name : '';

    const userResult: any = {
      firstName: val.firstName,
      lastName: val.lastName,
      email: val.email,
      phoneNumber: val.phoneNumber,
      roleId: val.roleId,
      roleName: roleName,
      isActive: val.isActive,
      clusterAssignments: assignments,
      departmentId: val.departmentId || null,
      
    };
    if (this.isEditMode) {
      userResult.id = (this.data.user as any).userId || this.data.user!.id;
    } else {
      userResult.password = val.password;
    }

    let employeeProfileResult: any = null;
    if (this.showPersonalTab()) {
      employeeProfileResult = {
        id: this.employeeProfile?.id,
        firstName: val.firstName,
        lastName: val.lastName,
        employeeCode: val.employeeCode || ('EMP-' + Math.floor(Math.random() * 1000000)),
        
        designation: val.designation,
        employeeType: parseInt(val.employeeType, 10),
        employmentStatus: parseInt(val.employmentStatus, 10),
        dateOfBirth: val.dateOfBirth,
        gender: parseInt(val.gender, 10),
        profileImageUrl: val.profileImageUrl
      };
    }

    
      let workerProfileResult: any = null;
      if (this.showWorkerTab() || this.data.isWorkerMode) {
        workerProfileResult = {
          firstName: val.firstName,
          lastName: val.lastName,
          workerCode: val.workerCode,
          aadhaarNumber: val.aadhaarNumber,
          panNumber: val.panNumber,
          bankAccountNumber: val.bankAccountNumber,
          bankIfscCode: val.bankIfscCode,
          primaryServiceCategoryId: val.primaryServiceCategoryId,
          workerSkillId: val.workerSkillId,
          profileImageUrl: this.profilePreview() || val.profileImageUrl,
          address: { fullAddress: 'N/A' } // Dummy for required nested object
        };
      }
      this.dialogRef.close({ user: userResult, employeeProfile: employeeProfileResult, workerProfile: workerProfileResult });

  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}