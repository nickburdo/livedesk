import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { provideRealtime, SocketTransport } from '@livedesk/realtime';
import { environment } from '../environments/environment';
import { CURRENT_ROLE, provideQueue } from '@livedesk/queue';
import { SessionService } from './session/session.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(appRoutes),
    provideStore(),
    isDevMode() ? provideStoreDevtools({ maxAge: 50 }) : [],
    provideRealtime(environment.realtime),
    provideQueue(),
    { provide: CURRENT_ROLE, useFactory: () => inject(SessionService).role },
    provideAppInitializer(() => inject(SocketTransport).connect()),
  ],
};
