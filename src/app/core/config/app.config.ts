import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface AppConfig {
  apiBaseUrl: string;
  appName: string;
  appVersion: string;
  defaultLanguage: string;
  supportedLanguages: string[];
  sessionTimeoutMinutes: number;
  maxLoginAttempts: number;
  mfaEnabled: boolean;
  mapsApiKey: string;
  mapsDefaultCenter: { lat: number; lng: number };
  mapsDefaultZoom: number;
  useMockData: boolean;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    apiBaseUrl: environment.apiUrl,
    appName: 'Rapid Help Admin',
    appVersion: '1.0.0',
    defaultLanguage: 'en',
    supportedLanguages: ['en', 'hi'],
    sessionTimeoutMinutes: 30,
    maxLoginAttempts: 5,
    mfaEnabled: true,
    mapsApiKey: environment.googleMapsApiKey,
    mapsDefaultCenter: { lat: 20.5937, lng: 78.9629 },
    mapsDefaultZoom: 5,
    useMockData: environment.useMockData,
  }),
});
