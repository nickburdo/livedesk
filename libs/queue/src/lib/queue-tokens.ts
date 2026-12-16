import { InjectionToken, Signal } from '@angular/core';
import { SessionRole } from '@livedesk/models';

export const CURRENT_ROLE = new InjectionToken<Signal<SessionRole | null>>(
  'CURRENT_ROLE',
);
