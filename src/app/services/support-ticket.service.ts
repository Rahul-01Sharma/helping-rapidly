import { Injectable, inject } from '@angular/core';
import { HttpService } from '../core/api/http.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

@Injectable({ providedIn: 'root' })
export class SupportTicketService {
  private readonly http = inject(HttpService);

  getAll() {
    return this.http.get<any>(API_ENDPOINTS.ADMIN_SUPPORT.TICKETS, {
      pageSize: '100',
      pageNumber: '1',
    });
  }

  getById(id: string) {
    return this.http.get<any>(API_ENDPOINTS.ADMIN_SUPPORT.GET_BY_ID(id));
  }

  assign(id: string) {
    return this.http.post<any>(API_ENDPOINTS.ADMIN_SUPPORT.ASSIGN(id), {});
  }

  approveCancellation(id: string, notes: string) {
    return this.http.post<any>(API_ENDPOINTS.ADMIN_SUPPORT.APPROVE_CANCELLATION(id), {
      isApproved: true,
      notes,
    });
  }

  updateStatus(id: string, status: number) {
    return this.http.post<any>(API_ENDPOINTS.ADMIN_SUPPORT.STATUS(id), { status });
  }

  addMessage(id: string, message: string, isInternalNote: boolean) {
    return this.http.post<any>(API_ENDPOINTS.ADMIN_SUPPORT.MESSAGES(id), {
      message,
      isInternalNote,
    });
  }
}
