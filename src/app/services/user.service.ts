import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, Observable, of } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { UserRole } from '../core/enums/app.enums';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { catchError, map } from 'rxjs/operators';
import { downloadBlob } from '../shared/utils/file-download.util';
import { EmployeeClusterAssignment } from '../models/cluster.model';

export interface RegisterRequest {
  firstName: string;
  lastName?: string;
  email: string;
  password?: string;
  phoneNumber?: string;
  roleName: string;
  roleId?: string;
  isCustomer?: boolean;
  isActive?: boolean;
  clusterAssignments?: EmployeeClusterAssignment[];
}

export interface RoleResponse {
  id: string;
  name: string;
  description: string;
}

export interface UpdateUserRequest {
  id: string;
  firstName: string;
  lastName?: string;
  email: string;
  phoneNumber?: string;
  roleName: string;
  clusterAssignments?: EmployeeClusterAssignment[];
}

export interface ApiResponse<T> {
  succeeded: boolean;
  messages: string[];
  data: T;
}

export interface PaginatedResult<T> {
  data: T[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
}

export interface UserResponse {
  id: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  userName: string;
  email: string;
  isActive: boolean;
  roleName: string;
  permissions: string[];
  serviceZone?: string;
  clusterAssignments?: EmployeeClusterAssignment[];
}

export function mapBackendRoleToFrontendRole(backendRole: string): UserRole {
  switch (backendRole) {
    case 'SuperAdmin':
      return UserRole.SUPER_ADMIN;
    case 'CEO':
      return UserRole.CEO;
    case 'OperationsHead':
      return UserRole.OPERATIONS_HEAD;
    case 'StateHead':
      return UserRole.STATE_HEAD;
    case 'RegionalManager':
      return UserRole.REGIONAL_MANAGER;
    case 'DistrictManager':
      return UserRole.DISTRICT_MANAGER;
    case 'AreaSupervisor':
      return UserRole.AREA_SUPERVISOR;
    case 'FinanceManager':
      return UserRole.FINANCE_MANAGER;
    case 'Accountant':
      return UserRole.ACCOUNTANT;
    case 'PayrollExecutive':
      return UserRole.PAYROLL_EXECUTIVE;
    case 'HRManager':
      return UserRole.HR_MANAGER;
    case 'Recruiter':
      return UserRole.RECRUITER;
    case 'SalesManager':
      return UserRole.SALES_MANAGER;
    case 'SalesExecutive':
      return UserRole.SALES_EXECUTIVE;
    case 'SupportManager':
      return UserRole.SUPPORT_MANAGER;
    case 'SupportExecutive':
      return UserRole.SUPPORT_EXECUTIVE;
    case 'InventoryManager':
      return UserRole.INVENTORY_MANAGER;
    case 'WarehouseManager':
      return UserRole.WAREHOUSE_MANAGER;
    case 'SupplierManager':
      return UserRole.SUPPLIER_MANAGER;
    case 'QAManager':
      return UserRole.QA_MANAGER;
    case 'QAExecutive':
      return UserRole.QA_EXECUTIVE;
    case 'ComplianceOfficer':
      return UserRole.COMPLIANCE_OFFICER;
    case 'TechAdmin':
      return UserRole.TECH_ADMIN;
    case 'DevOpsEngineer':
      return UserRole.DEVOPS_ENGINEER;
    default:
      return UserRole.SUPER_ADMIN;
  }
}
export interface UserFilters {
  stringSearch?: string;
  status?: string;
  emailStatus?: string | string[];
}

export interface RoleListQuery {
  pageSize?: number;
  pageNumber?: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: string;
  level?: string;
  scope?: string;
  status?: string;
}

export interface UserStats {
  customers: number;
  workers: number;
  /** Staff accounts (Employee role). */
  management: number;
  suspendedUsers: number;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  private exportHttp = inject(HttpClient);

  getUsers(
    pageSize: number = 10,
    pageNumber: number = 1,
    search: string = '',
    sortColumn: string = '',
    sortOrder: string = '',
  ): Observable<ApiResponse<PaginatedResult<UserResponse>>> {
    const payload = {
      pageSize,
      pageNumber,
      stringSearch: search,
      sortColumn,
      sortOrder,
    };
    return this.http.post<ApiResponse<PaginatedResult<UserResponse>>>(
      `${this.config.apiBaseUrl}/User/get-all`,
      payload,
    );
  }

  getUsersWithQuery(query: any): Observable<ApiResponse<PaginatedResult<UserResponse>>> {
    return this.http.post<ApiResponse<PaginatedResult<UserResponse>>>(
      `${this.config.apiBaseUrl}/User/get-all`,
      query,
    );
  }

  getUserStats(): Observable<UserStats> {
    const countQuery = (filters: Record<string, unknown> = {}) =>
      this.getUsersWithQuery({ pageNumber: 1, pageSize: 1, ...filters }).pipe(
        catchError(() => of({ succeeded: false, messages: [], data: null } as any)),
      );

    return forkJoin({
      customers: countQuery({ role: 'Customer' }),
      workers: countQuery({ role: 'Worker' }),
      management: countQuery({ role: 'Employee' }),
      suspended: countQuery({ isActive: false }),
    }).pipe(
      map(({ customers, workers, management, suspended }) => ({
        customers: customers.data?.totalCount ?? 0,
        workers: workers.data?.totalCount ?? 0,
        management: management.data?.totalCount ?? 0,
        suspendedUsers: suspended.data?.totalCount ?? 0,
      })),
    );
  }

  createUser(request: RegisterRequest): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.config.apiBaseUrl}/User/register`, request);
  }

  updateUser(id: string, request: UpdateUserRequest): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.config.apiBaseUrl}/User/update/${id}`, request);
  }

  /** Activates or suspends a user of any type (customer, worker, employee). */
  setUserStatus(id: string, isActive: boolean): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.config.apiBaseUrl}/User/status/${id}`, { isActive });
  }

  deleteUser(id: string, deactivateOnly = false): Observable<ApiResponse<any>> {
    const query = deactivateOnly ? '?deactivateOnly=true' : '';
    return this.http.delete<ApiResponse<any>>(`${this.config.apiBaseUrl}/User/delete/${id}${query}`);
  }

  getRoles(query: RoleListQuery = {}): Observable<ApiResponse<RoleResponse[]>> {
    const payload: RoleListQuery = {
      pageSize: 1000,
      pageNumber: 1,
      stringSearch: '',
      sortColumn: 'name',
      sortOrder: 'asc',
      ...query,
    };

    return this.http
      .post<ApiResponse<PaginatedResult<RoleResponse>>>(
        `${this.config.apiBaseUrl}${API_ENDPOINTS.ROLE.GET_ALL}`,
        payload,
      )
      .pipe(
        map((response) => ({
          ...response,
          data: response.data?.data ?? [],
        })),
      );
  }


  exportExcel(filters: UserFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.USER.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Users_${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: UserFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.USER.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Users_${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
