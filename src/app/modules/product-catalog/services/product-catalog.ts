import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { Product } from '../models/product';
import { APP_CONFIG } from '../../../core/config/app.config';
import { downloadBlob } from '../../../shared/utils/file-download.util';
import { API_ENDPOINTS } from '../../../core/api/api-endpoints';

export interface PaginatedResponse<T> {
  data: {
    data: T[];
    totalCount: number;
    pageNumber: number;
    pageSize: number;
  };
  messages: string[];
  succeeded: boolean;
}

export interface Result<T> {
  data: T;
  messages: string[];
  succeeded: boolean;
}

export interface ProductsFilters {
  stringSearch?: string;
  isActive?: boolean;
  serviceCategoryId?: string;
  fromDate?: string;
  toDate?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ProductCatalogService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/Product`;

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getAllProducts(
    pageNumber: number = 1,
    pageSize: number = 100,
  ): Observable<PaginatedResponse<Product>> {
    return this.http.post<PaginatedResponse<Product>>(`${this.apiUrl}/get-all`, {
      pageNumber,
      pageSize,
    });
  }

  getProductById(id: string): Observable<Result<Product>> {
    return this.http.get<Result<Product>>(`${this.apiUrl}/getbyid/${encodeURIComponent(id)}`);
  }

  createProduct(product: Partial<Product>): Observable<Result<string>> {
    return this.http.post<Result<string>>(`${this.apiUrl}/create`, product);
  }

  updateProduct(product: Partial<Product>): Observable<Result<string>> {
    if (!product.id) throw new Error('A product ID is required to update a product');
    return this.http.put<Result<string>>(`${this.apiUrl}/update/${encodeURIComponent(product.id!)}`, product);
  }

  deleteProduct(id: string): Observable<Result<string>> {
    return this.http.delete<Result<string>>(`${this.apiUrl}/delete/${id}`);
  }

  async getAllForFiltering(): Promise<Product[]> {
    const products = new Map<string, Product>();
    let pageNumber = 1;
    while (true) {
      const response = await firstValueFrom(this.getAllProducts(pageNumber++, 100));
      if (!response.succeeded || !response.data) throw new Error('Unable to load products');
      const previous = products.size;
      for (const product of response.data.data) products.set(product.id, product);
      if (products.size >= response.data.totalCount) return [...products.values()];
      if (products.size === previous) throw new Error('Incomplete product response');
    }
  }

  private buildExportBody(filters: ProductsFilters): ProductsFilters {
    const body: ProductsFilters = { stringSearch: filters.stringSearch?.trim() || '' };
    if (typeof filters.isActive === 'boolean') body.isActive = filters.isActive;
    if (filters.serviceCategoryId) body.serviceCategoryId = filters.serviceCategoryId;
    if (filters.fromDate) body.fromDate = filters.fromDate;
    if (filters.toDate) body.toDate = filters.toDate;
    return body;
  }

  exportExcel(filters: ProductsFilters = {}): Observable<void> {
    const body = this.buildExportBody(filters);
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.PRODUCT.EXPORT_EXCEL}`, body, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Products_${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: ProductsFilters = {}): Observable<void> {
    const body = this.buildExportBody(filters);
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.PRODUCT.EXPORT_PDF}`, body, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Products_${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
