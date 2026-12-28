import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { APP_CONFIG } from '../core/config/app.config';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { downloadBlob } from '../shared/utils/file-download.util';

export interface EmployeeProfileDto {
  id?: string;
  userId?: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  department?: string;
  designation?: string;
  profileImageUrl?: string;
  employeeType: number;
  employmentStatus: number;
  dateOfBirth?: string;
  gender: number;
}

@Injectable({ providedIn: 'root' })
export class EmployeeProfileService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getProfiles(pageSize: number = 10, pageNumber: number = 1, filters: any = {}): Observable<any> {
    const payload = { pageSize, pageNumber, ...filters };
    return this.http.post<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.EMPLOYEE_PROFILE.GET_ALL}`,
      payload,
    );
  }

  getProfileById(id: string): Observable<any> {
    return this.http.get<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.EMPLOYEE_PROFILE.GET_BY_ID(id)}`,
    );
  }

  createProfile(profile: EmployeeProfileDto): Observable<any> {
    return this.http.post<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.EMPLOYEE_PROFILE.CREATE}`,
      profile,
    );
  }

  updateProfile(id: string, profile: EmployeeProfileDto): Observable<any> {
    return this.http.put<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.EMPLOYEE_PROFILE.UPDATE(id)}`,
      profile,
    );
  }

  deleteProfile(id: string): Observable<any> {
    return this.http.delete<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.EMPLOYEE_PROFILE.DELETE(id)}`,
    );
  }

  exportExcel(filters: any = {}): Observable<void> {
    const payload = { ...filters, stringSearch: filters.stringSearch ?? filters.searchQuery };
    return this.http
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.EMPLOYEE_PROFILE.EXPORT_EXCEL}`, payload, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Employees_${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: any = {}): Observable<void> {
    const payload = { ...filters, stringSearch: filters.stringSearch ?? filters.searchQuery };
    return this.http
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.EMPLOYEE_PROFILE.EXPORT_PDF}`, payload, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Employees_${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
