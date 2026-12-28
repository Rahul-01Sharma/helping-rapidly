import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';
import { ApiResponse } from '../core/api/api-response.model';

/** Global business rules stored in the backend's single PlatformConfiguration row. */
export interface PlatformSettings {
  platformFeePercentage: number;
  gstPercentage: number;
  minimumWithdrawalAmount: number;
  freeCancellationMinutes: number;
  lateCancellationPenaltyPercentage: number;
  workerWaitingGraceMinutes: number;
  customerNoShowPenaltyPercentage: number;
  workerOfferAcceptanceMinutes: number;
}

export interface SettingsChange {
  id: number;
  userName: string;
  type: string;
  dateTime: string;
  oldValues: string | null;
  newValues: string | null;
  affectedColumns: string | null;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  platformFeePercentage: 10,
  gstPercentage: 18,
  minimumWithdrawalAmount: 100,
  freeCancellationMinutes: 3,
  lateCancellationPenaltyPercentage: 20,
  workerWaitingGraceMinutes: 10,
  customerNoShowPenaltyPercentage: 20,
  workerOfferAcceptanceMinutes: 5,
};

@Injectable({ providedIn: 'root' })
export class PlatformSettingsService {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  private get baseUrl(): string {
    return `${this.config.apiBaseUrl}/PlatformConfiguration`;
  }

  /** The GET endpoint returns the raw settings object (not a Result wrapper). */
  async get(): Promise<PlatformSettings> {
    const raw = await firstValueFrom(this.http.get<any>(this.baseUrl));
    const source = raw?.data ?? raw ?? {};
    return (Object.keys(DEFAULT_PLATFORM_SETTINGS) as (keyof PlatformSettings)[]).reduce(
      (acc, key) => ({ ...acc, [key]: Number(source[key] ?? DEFAULT_PLATFORM_SETTINGS[key]) }),
      {} as PlatformSettings,
    );
  }

  async save(settings: PlatformSettings): Promise<string> {
    try {
      const res = await firstValueFrom(this.http.put<ApiResponse<unknown>>(this.baseUrl, settings));
      if (res && res.succeeded === false) {
        throw new Error(res.messages?.join(' ') || 'Failed to save settings.');
      }
      return res?.messages?.[0] || 'Settings saved.';
    } catch (e) {
      if (e instanceof HttpErrorResponse) {
        if (e.status === 401 || e.status === 403) throw new Error('You do not have permission to change settings.');
        throw new Error(e.error?.messages?.join(' ') || 'Failed to save settings.');
      }
      throw e;
    }
  }

  /** Change history comes from the audit trail recorded on every authenticated save. */
  async getHistory(pageSize = 20): Promise<SettingsChange[]> {
    const res = await firstValueFrom(
      this.http.post<ApiResponse<any>>(`${this.config.apiBaseUrl}/Audit/get-all`, {
        tableName: 'PlatformConfiguration',
        pageNumber: 1,
        pageSize,
      }),
    );
    const data = res?.data?.data ?? res?.data ?? [];
    return Array.isArray(data) ? data : [];
  }
}
