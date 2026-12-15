import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { DemoTransport } from './demo-transport';
import { SocketTransport } from './socket-transport';
import { REALTIME_URL } from './realtime-tokens';
import { WebSocketTransport } from './web-socket-transport';

export type RealtimeConfig =
  | { readonly mode: 'demo' }
  | { readonly mode: 'server'; readonly url: string };

export function provideRealtime(config: RealtimeConfig): EnvironmentProviders {
  switch (config.mode) {
    case 'demo':
      return makeEnvironmentProviders([
        { provide: SocketTransport, useClass: DemoTransport },
      ]);
    case 'server':
      return makeEnvironmentProviders([
        { provide: REALTIME_URL, useValue: config.url },
        { provide: SocketTransport, useClass: WebSocketTransport },
      ]);
    default: {
      const unexpected: never = config;
      throw new Error(`Unknown mode: ${JSON.stringify(unexpected)}`);
    }
  }
}
