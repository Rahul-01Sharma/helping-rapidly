import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  WorkerSkill,
  CreateWorkerSkillRequest,
  UpdateWorkerSkillRequest,
  WorkerSkillFilters,
} from '../models/worker-skill.model';
import { ApiResponse, PaginatedResult } from './service-category.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { downloadBlob } from '../shared/utils/file-download.util';
import { map } from 'rxjs/operators';
import { HttpService } from '../core/api/http.service';
import { APP_CONFIG } from '../core/config/app.config';

export type { WorkerSkillFilters } from '../models/worker-skill.model';

@Injectable({ providedIn: 'root' })
export class WorkerSkillService {
  private readonly http = inject(HttpService);
  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getWorkerSkills(
    pageSize: number = 10,
    pageNumber: number = 1,
    serviceCategoryId?: string,
    stringSearch?: string,
    sortColumn?: string,
    sortOrder?: string,
  ): Observable<ApiResponse<PaginatedResult<WorkerSkill>>> {
    return this.http.post<PaginatedResult<WorkerSkill>>(API_ENDPOINTS.WORKER_SKILL.GET_ALL, {
      pageSize,
      pageNumber,
      ...(serviceCategoryId ? { serviceCategoryId } : {}),
      ...(stringSearch ? { stringSearch } : {}),
      ...(sortColumn && sortOrder ? { sortColumn, sortOrder } : {}),
    });
  }

  createWorkerSkill(request: CreateWorkerSkillRequest): Observable<ApiResponse<string>> {
    return this.http.post<string>(API_ENDPOINTS.WORKER_SKILL.CREATE, request);
  }

  updateWorkerSkill(
    id: string,
    request: UpdateWorkerSkillRequest,
  ): Observable<ApiResponse<string>> {
    return this.http.put<string>(API_ENDPOINTS.WORKER_SKILL.UPDATE(id), request);
  }

  deleteWorkerSkill(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<any>(API_ENDPOINTS.WORKER_SKILL.DELETE(id));
  }


  exportExcel(filters: WorkerSkillFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.WORKER_SKILL.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `worker-skill-${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: WorkerSkillFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.WORKER_SKILL.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `worker-skill-${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
