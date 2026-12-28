import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { UserRole } from '../enums/app.enums';
import { AppConstants } from '../constants/app.constants';
import { APP_CONFIG } from '../config/app.config';
import { PermissionService } from '../permissions/permission.service';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
  locationIds?: string[];
  permissions?: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
  mfaCode?: string;
}

interface ApiResponse<T> {
  succeeded: boolean;
  messages: string[];
  data: T;
}

interface LoginResponse {
  id: string;
  token: string;
  refreshToken: string;
  userImageURL: string;
  refreshTokenExpiryTime: string;
  permissions?: string[];
  roles?: string[];
}

function decodeJwt(token: string): any {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

function mapBackendRoleToFrontendRole(backendRole: string): UserRole | null {
  switch (backendRole) {
    case 'SuperAdmin':
    case 'PlatformAdmin': return UserRole.SUPER_ADMIN;
    case 'CEO': return UserRole.CEO;
    case 'OperationsHead':
    case 'NationalOperationsManager': return UserRole.OPERATIONS_HEAD;
    case 'StateHead':
    case 'StateOperationsManager': return UserRole.STATE_HEAD;
    case 'RegionalManager':
    case 'ClusterAdmin': return UserRole.REGIONAL_MANAGER;
    case 'DistrictManager':
    case 'DistrictOperationsManager': return UserRole.DISTRICT_MANAGER;
    case 'AreaSupervisor':
    case 'SubclusterManager': return UserRole.AREA_SUPERVISOR;
    case 'FinanceManager': return UserRole.FINANCE_MANAGER;
    case 'Accountant': return UserRole.ACCOUNTANT;
    case 'PayrollExecutive': return UserRole.PAYROLL_EXECUTIVE;
    case 'HRManager': return UserRole.HR_MANAGER;
    case 'Recruiter': return UserRole.RECRUITER;
    case 'SalesManager': return UserRole.SALES_MANAGER;
    case 'SalesExecutive': return UserRole.SALES_EXECUTIVE;
    case 'SupportManager': return UserRole.SUPPORT_MANAGER;
    case 'SupportExecutive': return UserRole.SUPPORT_EXECUTIVE;
    case 'InventoryManager': return UserRole.INVENTORY_MANAGER;
    case 'WarehouseManager': return UserRole.WAREHOUSE_MANAGER;
    case 'Supplier': return UserRole.SUPPLIER_MANAGER;
    case 'SupplierManager': return UserRole.SUPPLIER_MANAGER;
    case 'QAManager': return UserRole.QA_MANAGER;
    case 'QAExecutive': return UserRole.QA_EXECUTIVE;
    case 'ComplianceOfficer': return UserRole.COMPLIANCE_OFFICER;
    case 'TechAdmin': return UserRole.TECH_ADMIN;
    case 'DevOpsEngineer': return UserRole.DEVOPS_ENGINEER;
    default: return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);
  private permissionService = inject(PermissionService);

  private readonly _currentUser = signal<AuthUser | null>(null);
  private readonly _isAuthenticated = signal(false);
  private readonly _isLoading = signal(false);

  readonly currentUser = computed(() => this._currentUser());
  readonly isAuthenticated = computed(() => this._isAuthenticated());
  readonly isLoading = computed(() => this._isLoading());
  readonly userRole = computed(() => this._currentUser()?.role ?? null);

  getCurrentUserId(): string | null {
    return this._currentUser()?.id ?? null;
  }

  constructor() {
    this.checkExistingSession();
  }

  async login(request: LoginRequest): Promise<AuthUser> {
    this._isLoading.set(true);
    try {
      const payload = {
        UserName: request.email,
        Password: request.password
      };
      const response = await firstValueFrom(
        this.http.post<ApiResponse<LoginResponse>>(`${this.config.apiBaseUrl}/Auth/login`, payload)
      );

      if (!response.succeeded || !response.data) {
        throw new Error(response.messages?.join(', ') || 'Login failed');
      }

      const loginData = response.data;
      const claims = decodeJwt(loginData.token) || {};

      const roleClaim = claims['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || claims['role'];
      const backendRole = loginData.roles && loginData.roles.length > 0 
        ? loginData.roles[0] 
        : (Array.isArray(roleClaim) ? roleClaim[0] : roleClaim);
      
      const mappedRole = backendRole ? mapBackendRoleToFrontendRole(backendRole) : null;
      if (!mappedRole) {
        throw new Error('Access Denied: You do not have permissions to access the Admin Panel.');
      }

      const emailClaim = claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || claims['email'];
      const nameClaim = claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || claims['unique_name'] || claims['name'];
      const phoneClaim = claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/mobilephone'] || claims['phone'];

      const user: AuthUser = {
        id: loginData.id,
        email: emailClaim || request.email,
        name: nameClaim || 'User',
        role: mappedRole,
        avatar: loginData.userImageURL || undefined,
        phone: phoneClaim || undefined,
        permissions: loginData.permissions || [],
      };

      this._currentUser.set(user);
      this._isAuthenticated.set(true);

      localStorage.setItem(AppConstants.TOKEN_KEY, loginData.token);
      localStorage.setItem(AppConstants.REFRESH_TOKEN_KEY, loginData.refreshToken);
      localStorage.setItem(AppConstants.USER_KEY, JSON.stringify(user));

      // Load permissions after login
      this.permissionService.loadFromToken(loginData.permissions || [], mappedRole);

      return user;
    } catch (error: any) {
      this.logout();
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  logout(): void {
    this._currentUser.set(null);
    this._isAuthenticated.set(false);
    this.permissionService.clearPermissions();
    localStorage.removeItem(AppConstants.TOKEN_KEY);
    localStorage.removeItem(AppConstants.REFRESH_TOKEN_KEY);
    localStorage.removeItem(AppConstants.USER_KEY);
  }

  refreshToken(): Promise<string> {
    // Return existing token as fallback since refresh token logic on backend isn't standard in Controller
    const token = localStorage.getItem(AppConstants.TOKEN_KEY);
    return Promise.resolve(token || '');
  }

  async register(request: any): Promise<ApiResponse<any>> {
    const response = await firstValueFrom(
      this.http.post<ApiResponse<any>>(`${this.config.apiBaseUrl}/Auth/register`, request)
    );
    return response;
  }

  async verifyEmail(email: string, otp: number): Promise<ApiResponse<any>> {
    const response = await firstValueFrom(
      this.http.post<ApiResponse<any>>(`${this.config.apiBaseUrl}/Auth/verify-email`, { email, otp })
    );
    return response;
  }

  private checkExistingSession(): void {
    const token = localStorage.getItem(AppConstants.TOKEN_KEY);
    const userJson = localStorage.getItem(AppConstants.USER_KEY);
    if (token && userJson) {
      try {
        const user = JSON.parse(userJson) as AuthUser;
        this._currentUser.set(user);
        this._isAuthenticated.set(true);
        this.permissionService.loadFromToken(user.permissions || [], user.role);
      } catch {
        this.logout();
      }
    }
  }
}
