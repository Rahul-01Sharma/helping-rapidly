import { HttpInterceptorFn, HttpErrorResponse, HttpRequest, HttpBackend, HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, catchError, filter, switchMap, take, throwError } from 'rxjs';
import { AppConstants } from '../core/constants/app.constants';
import { environment } from '../../environments/environment';

let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

export const refreshTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  // Bypass the interceptor chain for refresh requests to prevent a 401 loop.
  const refreshHttp = new HttpClient(inject(HttpBackend));

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !req.url.includes('/Auth/login') && !req.url.includes('/Auth/refresh-token')) {
        if (isRefreshing) {
          // Queue requests while refreshing
          return refreshTokenSubject.pipe(
            filter(token => token !== null),
            take(1),
            switchMap((token) => {
              return next(addToken(req, token!));
            })
          );
        }

        isRefreshing = true;
        refreshTokenSubject.next(null);

        const refreshToken = localStorage.getItem(AppConstants.REFRESH_TOKEN_KEY);
        if (!refreshToken) {
          isRefreshing = false;
          localStorage.clear();
          router.navigate(['/auth/login']);
          return throwError(() => error);
        }

        const accessToken = localStorage.getItem(AppConstants.TOKEN_KEY) || '';
        return refreshHttp.post<any>(`${environment.apiUrl}/Auth/refresh-token`, {
          accessToken: accessToken,
          refreshToken: refreshToken,
        }).pipe(
          switchMap(response => {
            const data = response?.data ?? response;
            const newToken = data?.token ?? data?.accessToken;
            const newRefreshToken = data?.refreshToken ?? refreshToken;
            if (!newToken) throw new Error('Refresh response did not include an access token');

            localStorage.setItem(AppConstants.TOKEN_KEY, newToken);
            localStorage.setItem(AppConstants.REFRESH_TOKEN_KEY, newRefreshToken);
            isRefreshing = false;
            refreshTokenSubject.next(newToken);
            return next(addToken(req, newToken));
          }),
          catchError(refreshError => {
            isRefreshing = false;
            refreshTokenSubject.next(null);
            localStorage.removeItem(AppConstants.TOKEN_KEY);
            localStorage.removeItem(AppConstants.REFRESH_TOKEN_KEY);
            localStorage.removeItem(AppConstants.USER_KEY);
            router.navigate(['/auth/login']);
            return throwError(() => refreshError);
          }),
        );
      }
      return throwError(() => error);
    })
  );
};

function addToken(req: HttpRequest<any>, token: string): HttpRequest<any> {
  return req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });
}
