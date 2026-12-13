import { DeskEngine, EngineListener } from '@livedesk/desk-engine';
import { DeskGateway } from './desk.gateway';
import { Logger } from '@nestjs/common';

describe('DeskGateway', () => {
  function prepare() {
    let listener: EngineListener;
    const unsubscribe = vi.fn();
    const engine = {
      connect: vi.fn(),
      disconnect: vi.fn(),
      handleCommand: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      subscribe: vi.fn((l: EngineListener) => {
        listener = l;
        return unsubscribe;
      }),
    };
    const gateway = new DeskGateway(engine as unknown as DeskEngine);

    function createSocket() {
      return { readyState: 1, send: vi.fn() };
    }

    function connectSocket() {
      const socket = createSocket();
      gateway.handleConnection(socket);
      const sessionId = engine.connect.mock.lastCall?.[0];

      return { socket, sessionId };
    }

    return {
      engine,
      gateway,
      unsubscribe,
      createSocket,
      connectSocket,
      getListener: () => listener,
    };
  }

  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  suite('Sessions', () => {
    it('a connection opens a session in the engine', () => {
      const { connectSocket, engine } = prepare();
      connectSocket();

      expect(engine.connect).toHaveBeenCalledExactlyOnceWith(
        expect.any(String),
      );
    });

    it('each connection gets its own session id', () => {
      const { connectSocket } = prepare();
      const a = connectSocket();
      const b = connectSocket();

      expect(a.sessionId).not.toBe(b.sessionId);
    });

    it('a disconnect closes the session of that socket', () => {
      const { connectSocket, gateway, engine } = prepare();
      connectSocket();
      const b = connectSocket();
      gateway.handleDisconnect(b.socket);

      expect(engine.disconnect).toHaveBeenCalledExactlyOnceWith(b.sessionId);
    });

    it('a disconnect of an unknown socket does nothing', () => {
      const { createSocket, gateway, engine } = prepare();
      gateway.handleDisconnect(createSocket());

      expect(engine.disconnect).not.toHaveBeenCalled();
    });
  });
});
