import { HttpErrorResponse } from '@angular/common/http';
import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthStateService } from '../auth/auth-state.service';

const publicAuthPaths = ['/auth/login', '/auth/register'];

export const authTokenInterceptor: HttpInterceptorFn = (request, next) => {
  const authState = inject(AuthStateService);
  const router = inject(Router);
  const isApiRequest = request.url.startsWith(environment.apiUrl);
  const isPublicAuthRequest = publicAuthPaths.some((path) => request.url.endsWith(path));
  const accessToken = authState.accessToken();

  const authRequest = isApiRequest && accessToken && !isPublicAuthRequest
    ? request.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } })
    : request;

  return next(authRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && !isPublicAuthRequest) {
        authState.clearAuth();
        void router.navigate(['/login']);
      }

      return throwError(() => error);
    }),
  );
};
