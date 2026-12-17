import { Route } from '@angular/router';
import { sessionGuard } from './session/session.guard';

export const appRoutes: Route[] = [
  { path: '', pathMatch: 'full', redirectTo: 'queue' },
  {
    path: 'login',
    loadComponent: () => import('./login/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'queue',
    canActivate: [sessionGuard],
    loadComponent: () => import('./queue/queue-page').then((m) => m.QueuePage),
  },
  { path: '**', redirectTo: 'queue' },
];
