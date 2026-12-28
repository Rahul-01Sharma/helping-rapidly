import { Injectable, inject } from '@angular/core';
import { HttpService } from '../core/api/http.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

export interface CreatePaymentCommand {
  bookingId?: string;
  paymentMethod?: 'UPI' | 'Card' | 'NetBanking' | 'Cash' | 'Wallet';
  couponCode?: string | null;
}

export interface CapturePaymentCommand {
  paymentId?: string;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  gatewaySignature?: string | null;
  isSuccess?: boolean;
  failureReason?: string | null;
}

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpService);

  create<T = unknown>(command: CreatePaymentCommand): Promise<T> {
    return this.http.postData<CreatePaymentCommand, T>(API_ENDPOINTS.PAYMENT.CREATE, command);
  }

  capture<T = unknown>(command: CapturePaymentCommand): Promise<T> {
    return this.http.postData<CapturePaymentCommand, T>(API_ENDPOINTS.PAYMENT.CAPTURE, command);
  }

  getById<T = unknown>(id: string): Promise<T> {
    return this.http.getData<T>(API_ENDPOINTS.PAYMENT.GET_BY_ID(id));
  }
}
