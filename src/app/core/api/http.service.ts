import { isEnumFilterKey } from '../../shared/utils/status-filter.util';
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, firstValueFrom, throwError, timeout } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from './api-response.model';

/**
 * Centralized HTTP service for API calls.
 * Wraps Angular HttpClient with base URL, error handling, and response unwrapping.
 */
@Injectable({ providedIn: 'root' })
export class HttpService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  private handleError(error: HttpErrorResponse) {
    const errorDetails = {
      status: error.status,
      endpoint: error.url,
      message: error.message,
      responseBody: error.error,
    };
    console.error('🔴 [HTTP FAILURE]', errorDetails);
    const backendMessages = Array.isArray(error.error?.messages)
      ? error.error.messages.filter(Boolean).join(', ')
      : '';
    return throwError(
      () => new Error(backendMessages || error.error?.detail || error.error?.message || error.message || 'API Request Failed'),
    );
  }

  /** Full GET request returning raw ApiResponse */
  get<T>(
    endpoint: string,
    params?: HttpParams | Record<string, any>,
  ): Observable<ApiResponse<T>> {
    return this.http
      .get<ApiResponse<T>>(`${this.baseUrl}${endpoint}`, { params: this.toHttpParams(params) })
      .pipe(catchError(this.handleError));
  }

  /** Full GET returning paged response */
  getPaged<T>(
    endpoint: string,
    params?: HttpParams | Record<string, any>,
  ): Observable<PagedResponse<T>> {
    return this.http
      .get<PagedResponse<T>>(`${this.baseUrl}${endpoint}`, { params: this.toHttpParams(params) })
      .pipe(catchError(this.handleError));
  }

  /** POST request returning raw ApiResponse */
  post<T>(endpoint: string, body: any): Observable<ApiResponse<T>> {
    return this.http
      .post<ApiResponse<T>>(`${this.baseUrl}${endpoint}`, body)
      .pipe(catchError(this.handleError));
  }

  /** POST request returning paged response */
  postPaged<T>(endpoint: string, body: any): Observable<PagedResponse<T>> {
    return this.http
      .post<PagedResponse<T>>(`${this.baseUrl}${endpoint}`, body)
      .pipe(
        // Prevent a stalled list endpoint from holding the global loader open forever.
        timeout({ first: Object.entries(body ?? {}).some(([key, value]) =>
          isEnumFilterKey(key) && Array.isArray(value) && value.length > 1) ? 60000 : 8000 }),
        catchError(this.handleError),
      );
  }

  /** PUT request returning raw ApiResponse */
  put<T>(endpoint: string, body: any): Observable<ApiResponse<T>> {
    return this.http
      .put<ApiResponse<T>>(`${this.baseUrl}${endpoint}`, body)
      .pipe(catchError(this.handleError));
  }

  /** DELETE request returning raw ApiResponse */
  delete<T>(endpoint: string): Observable<ApiResponse<T>> {
    return this.http
      .delete<ApiResponse<T>>(`${this.baseUrl}${endpoint}`)
      .pipe(catchError(this.handleError));
  }

  /** POST and unwrap to data (promise-based for async/await usage) */
  async postData<TReq, TRes>(endpoint: string, body: TReq): Promise<TRes> {
    const response = await firstValueFrom(this.post<TRes>(endpoint, body));
    if (!response.succeeded) {
      throw new Error(response.messages?.join(', ') || 'Request failed');
    }
    return response.data;
  }

  /** GET and unwrap to data (promise-based) */
  async getData<T>(endpoint: string, params?: HttpParams | Record<string, any>): Promise<T> {
    const response = await firstValueFrom(this.get<T>(endpoint, params));
    if (!response.succeeded) {
      throw new Error(response.messages?.join(', ') || 'Request failed');
    }
    return response.data;
  }
  /** GET request returning a file/blob */
  getBlob(endpoint: string, params?: HttpParams | Record<string, any>): Observable<Blob> {
    return this.http
      .get(`${this.baseUrl}${endpoint}`, {
        params: this.toHttpParams(params),
        responseType: 'blob',
      })
      .pipe(
        catchError((error: HttpErrorResponse) => {
          console.error('🔴 [FILE DOWNLOAD FAILURE]', {
            status: error.status,
            endpoint: error.url,
            error: error.error,
          });

          return throwError(() => error);
        }),
      );
  }

  /** PUT and unwrap to data (promise-based) */
  async putData<TReq, TRes>(endpoint: string, body: TReq): Promise<TRes> {
    const response = await firstValueFrom(this.put<TRes>(endpoint, body));
    if (!response.succeeded) {
      throw new Error(response.messages?.join(', ') || 'Request failed');
    }
    return response.data;
  }

  /** DELETE and unwrap (promise-based) */
  async deleteData<T>(endpoint: string): Promise<T> {
    const response = await firstValueFrom(this.delete<T>(endpoint));
    if (!response.succeeded) {
      throw new Error(response.messages?.join(', ') || 'Request failed');
    }
    return response.data;
  }

  /** POST paged and unwrap (promise-based) */
  async postPagedData<TReq, TRes>(
    endpoint: string,
    body: TReq,
  ): Promise<{ data: TRes[]; totalCount: number }> {
    const response = (await firstValueFrom(this.postPaged<any>(endpoint, body))) as any;
    if (
      response &&
      response.data &&
      !Array.isArray(response.data) &&
      Array.isArray(response.data.data)
    ) {
      return {
        data: response.data.data,
        totalCount: response.data.totalCount ?? response.totalCount ?? 0,
      };
    }
    return {
      data: Array.isArray(response.data) ? response.data : [],
      totalCount: response.totalCount || 0,
    };
  }

  /** Upload file as FormData */
  upload<T>(endpoint: string, formData: FormData): Observable<ApiResponse<T>> {
    return this.http
      .post<ApiResponse<T>>(`${this.baseUrl}${endpoint}`, formData)
      .pipe(catchError(this.handleError));
  }

  private toHttpParams(params?: HttpParams | Record<string, any>): HttpParams | undefined {
    if (!params) return undefined;
    if (params instanceof HttpParams) return params;
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        for (const item of Array.isArray(value) ? value : [value]) {
          httpParams = httpParams.append(key, String(item));
        }
      }
    });
    return httpParams;
  }
}
