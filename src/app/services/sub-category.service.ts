import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import {
  SubCategory,
  CreateSubCategoryRequest,
  UpdateSubCategoryRequest,
} from '../models/sub-category.model';
import { ApiResponse, PaginatedResult } from './service-category.service';

import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { downloadBlob } from '../shared/utils/file-download.util';
import { map } from 'rxjs/operators';

export interface SubCategoryFilters {
  serviceCategory?: string;
  subCategory?: string;
  stringSearch?: string;
  isActive?: boolean;
  slug?: string;
  description?: string;
  displayOrder?: number;
}

@Injectable({ providedIn: 'root' })
export class SubCategoryService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  private exportHttp = inject(HttpClient);

  getSubCategories(
    pageSize: number = 10,
    pageNumber: number = 1,
    stringSearch: string = '',
  ): Observable<ApiResponse<PaginatedResult<SubCategory>>> {
    return this.http.post<ApiResponse<PaginatedResult<SubCategory>>>(
      `${this.config.apiBaseUrl}/SubCategory/get-all`,
      { pageSize, pageNumber, stringSearch: stringSearch },
    );
  }

  getSubCategoriesWithQuery(query: any): Observable<ApiResponse<PaginatedResult<SubCategory>>> {
    return this.http.post<ApiResponse<PaginatedResult<SubCategory>>>(
      `${this.config.apiBaseUrl}/SubCategory/get-all`,
      query,
    );
  }

  createSubCategory(request: CreateSubCategoryRequest): Observable<ApiResponse<SubCategory>> {
    const formData = new FormData();
    formData.append('categoryId', request.categoryId);
    formData.append('name', request.name);
    formData.append('slug', request.slug);
    formData.append('description', request.description || '');
    if (request.icon) {
      formData.append('icon', request.icon);
    }
    formData.append('displayOrder', request.displayOrder.toString());
    formData.append('isActive', request.isActive.toString());

    return this.http.post<ApiResponse<SubCategory>>(
      `${this.config.apiBaseUrl}/SubCategory/create`,
      formData,
    );
  }

  updateSubCategory(
    id: string,
    request: UpdateSubCategoryRequest,
  ): Observable<ApiResponse<SubCategory>> {
    const formData = new FormData();
    formData.append('id', id);
    formData.append('categoryId', request.categoryId);
    formData.append('name', request.name);
    formData.append('slug', request.slug);
    formData.append('description', request.description || '');
    if (request.icon) {
      formData.append('icon', request.icon);
    }
    formData.append('displayOrder', request.displayOrder.toString());
    formData.append('isActive', request.isActive.toString());

    return this.http.put<ApiResponse<SubCategory>>(
      `${this.config.apiBaseUrl}/SubCategory/update/${id}`,
      formData,
    );
  }

  deleteSubCategory(id: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.config.apiBaseUrl}/SubCategory/delete/${id}`);
  }


  exportExcel(filters: SubCategoryFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SUB_CATEGORY.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `sub-category-${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: SubCategoryFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SUB_CATEGORY.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `sub-category-${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
