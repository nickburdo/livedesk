import { InjectionToken } from '@angular/core';
import {
  EnginePorts,
  systemClock,
  systemRandom,
  SystemScheduler,
} from '@livedesk/desk-engine';

export const ENGINE_PORTS = new InjectionToken<EnginePorts>('ENGINE_PORTS', {
  providedIn: 'root',
  factory: () => ({
    clock: systemClock,
    random: systemRandom,
    scheduler: new SystemScheduler(),
  }),
});

export const WEB_SOCKET_FACTORY = new InjectionToken<
  (url: string) => WebSocket
>('WEB_SOCKET_FACTORY', {
  providedIn: 'root',
  factory: () => (url) => new WebSocket(url),
});

export const REALTIME_URL = new InjectionToken<string>('REALTIME_URL');
