import { statusFilterInterceptor } from './interceptors/status-filter.interceptor';
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  importProvidersFrom,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { NgxPermissionsModule } from 'ngx-permissions';
import { provideToastr } from 'ngx-toastr';
import { CustomPaginatorIntl } from './core/config/custom-paginator-intl';

import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';
import { loaderInterceptor } from './interceptors/loader.interceptor';
import { refreshTokenInterceptor } from './interceptors/refresh-token.interceptor';
import { provideAnimations } from '@angular/platform-browser/animations';
import { CustomToastComponent } from './shared/components/custom-toast/custom-toast.component';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      withInterceptors([
        authInterceptor,
        refreshTokenInterceptor,
        loaderInterceptor,
        errorInterceptor,
        statusFilterInterceptor,
      ]),
    ),
    provideAnimationsAsync(),
    provideNativeDateAdapter(),
    importProvidersFrom(NgxPermissionsModule.forRoot()),
    provideToastr({
      toastComponent: CustomToastComponent,
      positionClass: 'toast-top-right',
      preventDuplicates: true,
      progressBar: true,
      newestOnTop: true,
      maxOpened: 3,
      closeButton: true,
      timeOut: 4000,
      extendedTimeOut: 1000,
      tapToDismiss: true,
      progressAnimation: 'decreasing'
    }),
    { provide: MatPaginatorIntl, useClass: CustomPaginatorIntl },
  ],
};
