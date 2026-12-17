import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { SessionService } from './session.service';

export const sessionGuard: CanActivateFn = () =>
  inject(SessionService).role() !== null
    ? true
    : inject(Router).createUrlTree(['/login']);
