import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { AppConstants } from '../core/constants/app.constants';

export const authGuard: CanMatchFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated() && localStorage.getItem(AppConstants.TOKEN_KEY)) {
    return true;
  }
  auth.logout();
  router.navigate(['/auth/login']);
  return false;
};
