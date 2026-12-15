import { provideRealtime, RealtimeConfig } from './provide-realtime';
import { TestBed } from '@angular/core/testing';
import { SocketTransport } from './socket-transport';
import { DemoTransport } from './demo-transport';
import { REALTIME_URL } from './realtime-tokens';
import { WebSocketTransport } from './web-socket-transport';

describe('provideRealtime', () => {
  function prepare(config: RealtimeConfig) {
    TestBed.configureTestingModule({
      providers: [provideRealtime(config)],
    });
    const transport = TestBed.inject(SocketTransport);

    return { transport };
  }

  it('demo mode provides the demo transport', () => {
    const { transport } = prepare({ mode: 'demo' });

    expect(transport).toBeInstanceOf(DemoTransport);
  });

  it('server mode provides the WebSocket transport and the url', () => {
    const { transport } = prepare({ mode: 'server', url: 'ws://test/ws' });

    expect(transport).toBeInstanceOf(WebSocketTransport);
    expect(TestBed.inject(REALTIME_URL)).toBe(`ws://test/ws`);
  });
});
