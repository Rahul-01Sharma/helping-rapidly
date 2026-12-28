import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

@Injectable({ providedIn: 'root' })
export class FileService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  uploadFile(file: File, prefix: string = 'general'): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<any>(
      `${this.config.apiBaseUrl}${API_ENDPOINTS.FILE.UPLOAD}?prefix=${prefix}`,
      formData
    );
  }
}
