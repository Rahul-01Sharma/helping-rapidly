import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError, from, switchMap } from 'rxjs';
import { ToastService } from '../services/toast.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toastService = inject(ToastService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      console.error('HTTP Error Interceptor caught:', error);

      if (error.error instanceof Blob && error.error.type === 'application/json') {
        return from(error.error.text()).pipe(
          switchMap((text) => {
            try {
              const parsed = JSON.parse(text);
              const customError = new HttpErrorResponse({
                error: parsed,
                headers: error.headers,
                status: error.status,
                statusText: error.statusText,
                url: error.url || undefined
              });
              return handleParsedError(customError, req, toastService);
            } catch {
              return handleParsedError(error, req, toastService);
            }
          })
        );
      }

      return handleParsedError(error, req, toastService);
    })
  );
};

function handleParsedError(error: HttpErrorResponse, req: any, toastService: ToastService) {
  let errorMessage = 'An unexpected error occurred. Please try again later.';
  let errorTitle = 'Error';
  const backendMessage = Array.isArray(error.error?.messages)
    ? error.error.messages.filter(Boolean).join(', ')
    : error.error?.detail || error.error?.message;

  switch (error.status) {
    case 0:
      errorTitle = 'Connection Error';
      errorMessage = 'Unable to connect to server. Please check your connection.';
      break;
    case 400:
      errorTitle = 'Invalid Request';
      const validationErrors = error.error?.errors;
      if (validationErrors) {
        errorMessage = Object.values(validationErrors).flat().join(', ');
      } else {
        errorMessage = error.error?.messages?.join(', ') || error.error?.message || 'The data provided is invalid.';
      }
      break;
    case 401:
      // Let refresh token interceptor handle this
      return throwError(() => error);
    case 403:
      errorTitle = 'Permission Denied';
      errorMessage = 'You do not have permission to perform this action.';
      break;
    case 404:
      // Suppress snackbar for the missing worker-onboarding endpoint
      if (req.url.includes('/WorkerOnboarding/status')) {
        return throwError(() => error);
      }
      errorTitle = 'Not Found';
      errorMessage = 'The requested resource was not found.';
      break;
    case 409:
      errorTitle = 'Action Conflict';
      errorMessage = error.error?.messages?.join(', ') || 'A conflict occurred with the current state. Please try again.';
      break;
    case 422:
      errorTitle = 'Validation Failed';
      errorMessage = error.error?.messages?.join(', ') || 'Invalid data provided.';
      break;
    case 500:
      errorTitle = 'Server Error';
      errorMessage = backendMessage || 'An internal server error occurred. Please try again later.';
      break;
  }

  toastService.error(errorMessage, errorTitle);
  return throwError(() => error);
}
