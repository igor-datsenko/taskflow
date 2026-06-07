import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { AuthStateService } from '../auth/auth-state.service';

const INVITATION_TOKEN_KEY = 'taskflow.pendingInvitationToken';

export const invitationAcceptGuard: CanActivateFn = (route) => {
  const authState = inject(AuthStateService);
  const router = inject(Router);
  const token = route.queryParamMap.get('token');

  if (authState.isAuthenticated()) {
    return true;
  }

  if (token) {
    localStorage.setItem(INVITATION_TOKEN_KEY, token);
  }

  return router.createUrlTree(['/login'], {
    queryParams: {
      returnUrl: '/invitations/accept',
      token,
    },
  });
};

export { INVITATION_TOKEN_KEY };
