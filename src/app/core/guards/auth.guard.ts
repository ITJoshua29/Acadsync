import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

function waitForAuth(auth: AuthService): Promise<void> {
  if (!auth.loading()) return Promise.resolve();
  return new Promise((resolve) => {
    const i = setInterval(() => {
      if (!auth.loading()) { clearInterval(i); resolve(); }
    }, 30);
  });
}

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await waitForAuth(auth);
  return auth.isLoggedIn() ? true : router.createUrlTree(['/']);
};

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await waitForAuth(auth);
  if (auth.isAdmin()) return true;
  if (auth.isStudent()) return router.createUrlTree(['/student']);
  return router.createUrlTree(['/']);
};

export const studentGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await waitForAuth(auth);
  if (auth.isStudent()) return true;
  if (auth.isAdmin()) return router.createUrlTree(['/admin']);
  return router.createUrlTree(['/']);
};
