const fs = require('fs');
const path = 'employee-management/dialogs/user-dialog.ts';
let ts = fs.readFileSync(path, 'utf8');

ts = ts.replace(/import \{ ClusterService \} from '\.\.\/\.\.\/\.\.\/services\/cluster\.service';/, "import { ClusterService } from '../../../services/cluster.service';\nimport { HttpClient } from '@angular/common/http';\nimport { environment } from '../../../../environments/environment';");

ts = ts.replace(/export class UserDialog implements OnInit \{/, "export class UserDialog implements OnInit {\n  departments = signal<any[]>([]);\n  maxDate = new Date();\n  private http = inject(HttpClient);");

ts = ts.replace(/ngOnInit\(\): void \{/, "ngOnInit(): void {\n    this.loadDepartments();");

ts = ts.replace(/loadRoles\(\): void \{/, "loadDepartments(): void {\n    this.http.get<any>(`${environment.apiUrl}/api/Department`).subscribe({\n      next: (res) => {\n        if (res && res.succeeded) {\n          this.departments.set(res.data || []);\n        }\n      },\n      error: (err) => console.error('Failed to load departments', err)\n    });\n  }\n\n  loadRoles(): void {");

// Move departmentId and dateOfBirth to userResult
ts = ts.replace(/clusterAssignments: assignments,/, "clusterAssignments: assignments,\n      departmentId: val.departmentId,\n      dateOfBirth: val.dateOfBirth,");

ts = ts.replace(/department: \['', \[Validators\.maxLength\(100\)\]\]/, "departmentId: ['']");
ts = ts.replace(/department: val\.department,/, "");
ts = ts.replace(/dateOfBirth: val\.dateOfBirth,/, "");
ts = ts.replace(/department: this\.employeeProfile\.department,/, "departmentId: this.employeeProfile.departmentId,"); // Assuming we want it mapped if it was there
ts = ts.replace(/this\.userForm\.patchValue\(\{/, "this.userForm.patchValue({\n              dateOfBirth: this.employeeProfile.dateOfBirth,");

fs.writeFileSync(path, ts);
console.log('Modified TS');
