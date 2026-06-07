import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { AuthStateService } from '../auth/auth-state.service';

export const defaultRedirectGuard: CanActivateFn = () => {
  const authState = inject(AuthStateService);
  const router = inject(Router);

  return router.createUrlTree([authState.isAuthenticated() ? '/workspaces' : '/login']);
};
