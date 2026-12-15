import { FakeRandom, FakeTime } from '@livedesk/desk-engine/testing';
import { Mock, MockInstance } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  ENGINE_PORTS,
  REALTIME_URL,
  WEB_SOCKET_FACTORY,
} from './realtime-tokens';
import { WebSocketTransport } from './web-socket-transport';
import { ClientCommand, ServerEvent } from '@livedesk/models';

describe('WebSocketTransport', () => {
  interface FakeSocket {
    onopen: (() => void) | null;
    onmessage: ((message: { data: unknown }) => void) | null;
    onclose: (() => void) | null;
    send: Mock;
    close: Mock;
  }

  const URL = 'ws://test/ws';
  const MODE_CHANGED: ServerEvent = {
    event: 'assignment.mode-changed',
    data: { mode: 'manual' },
  };
  const SNAPSHOT_REQUEST: ClientCommand = {
    event: 'snapshot.request',
    data: null,
  };
  let warn: MockInstance;

  function prepare(randoms: number[] = [0.5]) {
    const time = new FakeTime();
    const sockets: FakeSocket[] = [];

    const createSocket = vi.fn<(url: string) => WebSocket>(() => {
      const socket: FakeSocket = {
        onopen: null,
        onmessage: null,
        onclose: null,
        send: vi.fn(),
        close: vi.fn(() => socket.onclose?.()),
      };
      sockets.push(socket);
      return socket as unknown as WebSocket;
    });

    TestBed.configureTestingModule({
      providers: [
        WebSocketTransport,
        { provide: REALTIME_URL, useValue: URL },
        { provide: WEB_SOCKET_FACTORY, useValue: createSocket },
        {
          provide: ENGINE_PORTS,
          useValue: {
            clock: time,
            random: new FakeRandom(randoms),
            scheduler: time,
          },
        },
      ],
    });
    const transport = TestBed.inject(WebSocketTransport);
    const lastSocket = () => sockets[sockets.length - 1];
    const serverAccepts = () => lastSocket().onopen?.();
    const serverSends = (data: unknown) => lastSocket().onmessage?.({ data });
    const connectionDrops = () => lastSocket().onclose?.();
    const received: ServerEvent[] = [];
    transport.events$.subscribe((event: ServerEvent) => received.push(event));

    return {
      transport,
      time,
      createSocket,
      lastSocket,
      serverAccepts,
      serverSends,
      connectionDrops,
      received,
    };
  }

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  suite('Connection, receiving, and sending', () => {
    it('starts offline', () => {
      const { transport, createSocket } = prepare();

      expect(transport.state()).toBe('offline');
      expect(createSocket).not.toHaveBeenCalled();
    });
    it('connect opens a socket to the url and is reconnecting', () => {
      const { transport, createSocket } = prepare();
      transport.connect();

      expect(createSocket).toHaveBeenCalledExactlyOnceWith(URL);
      expect(transport.state()).toBe('reconnecting');
    });
    it('becomes connected when the server accepts', () => {
      const { transport, serverAccepts } = prepare();
      transport.connect();
      serverAccepts();

      expect(transport.state()).toBe('connected');
    });

    it('connect does nothing when already connecting', () => {
      const { transport, createSocket } = prepare();
      transport.connect();
      transport.connect();

      expect(createSocket).toHaveBeenCalledOnce();
    });

    it('a server event goes to events$', () => {
      const { transport, serverAccepts, serverSends, received } = prepare();
      transport.connect();
      serverAccepts();
      serverSends(JSON.stringify(MODE_CHANGED));

      expect(received).toEqual([MODE_CHANGED]);
      expect(warn).not.toHaveBeenCalled();
    });

    const INVALID_MESSAGES = [
      { name: 'not json', message: 'not json' },
      {
        name: 'unknown event',
        message: JSON.stringify({ event: 'foo', data: null }),
      },
      { name: 'not string', message: 42 },
    ];
    it.each(INVALID_MESSAGES)(
      'an invalid message from the server ($name) is dropped with a warning',
      ({ message }) => {
        const { transport, serverAccepts, serverSends, received } = prepare();
        transport.connect();
        serverAccepts();
        serverSends(message);

        expect(received).toEqual([]);
        expect(warn).toHaveBeenCalledOnce();
      },
    );

    it('send passes the command to the socket when connected', () => {
      const { transport, serverAccepts, lastSocket } = prepare();
      transport.connect();
      serverAccepts();
      transport.send(SNAPSHOT_REQUEST);

      expect(lastSocket().send).toHaveBeenCalledExactlyOnceWith(
        JSON.stringify(SNAPSHOT_REQUEST),
      );
    });

    it('send without a connection is dropped with a warning', () => {
      const { transport, lastSocket } = prepare();
      transport.send(SNAPSHOT_REQUEST);
      transport.connect();
      transport.send(SNAPSHOT_REQUEST);

      expect(lastSocket().send).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('disconnect closes the socket and goes offline', () => {
      const { transport, serverAccepts, lastSocket } = prepare();
      transport.connect();
      serverAccepts();
      transport.disconnect();

      expect(lastSocket().close).toHaveBeenCalledOnce();
      expect(transport.state()).toBe('offline');
    });
  });

  suite('Reconnecting', () => {
    it('a drop starts reconnecting after a pause', () => {
      const { transport, serverAccepts, connectionDrops, time, createSocket } =
        prepare();
      transport.connect();
      serverAccepts();
      connectionDrops();

      expect(transport.state()).toBe('reconnecting');

      time.advance(499);

      expect(createSocket).toHaveBeenCalledOnce();

      time.advance(1);

      expect(createSocket).toHaveBeenCalledTimes(2);
    });

    it('pauses grow while attempts fail', () => {
      const { transport, serverAccepts, connectionDrops, time, createSocket } =
        prepare();
      transport.connect();
      serverAccepts();
      connectionDrops();
      time.advance(500);
      connectionDrops();
      time.advance(999);

      expect(createSocket).toHaveBeenCalledTimes(2);

      time.advance(1);
      connectionDrops();

      expect(createSocket).toHaveBeenCalledTimes(3);

      time.advance(1999);

      expect(createSocket).toHaveBeenCalledTimes(3);

      time.advance(1);

      expect(createSocket).toHaveBeenCalledTimes(4);
    });

    it('a successful reconnect resets the pauses', () => {
      const { transport, serverAccepts, connectionDrops, time, createSocket } =
        prepare();
      transport.connect();
      serverAccepts();
      connectionDrops();
      time.advance(500);
      connectionDrops();
      time.advance(1000);
      serverAccepts();

      expect(transport.state()).toBe('connected');

      connectionDrops();
      time.advance(500);

      expect(createSocket).toHaveBeenCalledTimes(4);
    });

    it('a failed first attempt also retries', () => {
      const { transport, connectionDrops, time, createSocket } = prepare();
      transport.connect();
      connectionDrops();
      time.advance(500);

      expect(createSocket).toHaveBeenCalledTimes(2);
    });

    it('disconnect stops reconnecting', () => {
      const { transport, serverAccepts, connectionDrops, time, createSocket } =
        prepare();
      transport.connect();
      serverAccepts();
      connectionDrops();
      transport.disconnect();
      time.advance(30000);

      expect(createSocket).toHaveBeenCalledOnce();
      expect(transport.state()).toBe('offline');
    });

    it('disconnect does not count as a drop', () => {
      const { transport, serverAccepts, time, createSocket } = prepare();
      transport.connect();
      serverAccepts();
      transport.disconnect();
      time.advance(30000);

      expect(createSocket).toHaveBeenCalledOnce();
      expect(transport.state()).toBe('offline');
    });

    it('disconnect resets the pauses', () => {
      const { transport, connectionDrops, time, createSocket } = prepare();
      transport.connect();
      connectionDrops();
      transport.disconnect();
      transport.connect();
      connectionDrops();
      time.advance(500);

      expect(createSocket).toHaveBeenCalledTimes(3);
    });
  });

  suite('After code review', () => {
    it('a failed socket creation counts as a drop', () => {
      const { transport, serverAccepts, time, createSocket } = prepare();
      createSocket.mockImplementationOnce(() => {
        throw new Error('bad url');
      });
      const error = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      transport.connect();

      expect(transport.state()).toBe('reconnecting');
      expect(error).toHaveBeenCalledOnce();

      time.advance(500);

      expect(createSocket).toHaveBeenCalledTimes(2);

      serverAccepts();

      expect(transport.state()).toBe('connected');
    });

    it('destroying the injector closes the socket', () => {
      const { transport, serverAccepts, lastSocket, time, createSocket } =
        prepare();
      transport.connect();
      serverAccepts();
      TestBed.resetTestingModule();

      expect(lastSocket().close).toHaveBeenCalledOnce();

      time.advance(30000);

      expect(createSocket).toHaveBeenCalledOnce();
    });
  });
});
