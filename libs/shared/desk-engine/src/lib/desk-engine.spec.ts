import { DeskEngine } from './desk-engine';
import { DEFAULT_ENGINE_CONFIG, EngineConfig } from './engine-config';
import { Snapshot } from '@livedesk/models';
import { FakeTime } from './fake-time';
import { FakeRandom } from './fake-random';
import { SessionId } from './engine-emitter';

describe('DeskEngine', () => {
  const CREATED_AT = 5000;

  function createEngine(config: EngineConfig = DEFAULT_ENGINE_CONFIG) {
    const time = new FakeTime();
    time.advance(CREATED_AT); // the clock moved before the engine was created
    const engine = new DeskEngine(
      { clock: time, random: new FakeRandom(), scheduler: time },
      config,
    );
    return { engine, time };
  }

  function startAndConnect(sessionId: SessionId) {
    const engine = createEngine().engine;
    const listener = vi.fn();
    engine.subscribe(listener);
    engine.connect(sessionId);
    return { engine, listener };
  }

  it('returns snapshot with all operators from config in order', () => {
    const snapshot = createEngine().engine.getSnapshot();
    const operators = snapshot.operators.map((operator) => ({
      id: operator.id,
      name: operator.name,
    }));
    expect(operators).toEqual(DEFAULT_ENGINE_CONFIG.operators);
  });

  it('returns a snapshot in which, for every operator, status is `online`, `currentTicketId` is null and `idleSince` is equal to `CREATED_AT`', () => {
    const snapshot = createEngine().engine.getSnapshot();
    snapshot.operators.forEach((operator) => {
      expect(operator.status).toBe('online');
      expect(operator.currentTicketId).toBeNull();
      expect(operator.idleSince).toBe(CREATED_AT);
    });
  });

  it('returns snapshot without tickets', () => {
    const snapshot = createEngine().engine.getSnapshot();
    expect(snapshot.tickets).toEqual([]);
  });

  it('returns snapshot with assignmentMode is equal `auto`', () => {
    const snapshot = createEngine().engine.getSnapshot();
    expect(snapshot.assignmentMode).toBe('auto');
  });

  it('returns snapshot with custom operators', () => {
    const operators = [
      { id: 'op-11', name: 'Joe' },
      { id: 'op-12', name: 'Alise' },
    ];
    const { engine } = createEngine({
      ...DEFAULT_ENGINE_CONFIG,
      operators,
    });
    const actualOperators = engine.getSnapshot().operators.map((operator) => ({
      id: operator.id,
      name: operator.name,
    }));

    expect(actualOperators).toEqual(operators);
  });

  it('the snapshot follows the Snapshot schema from the models', () => {
    const snapshot = createEngine().engine.getSnapshot();
    const result = Snapshot.safeParse(snapshot);
    expect(result.error).toBeUndefined();
  });

  it('`connect` and `disconnect` do not trigger events', () => {
    const engine = createEngine().engine;
    const listener = vi.fn();
    engine.subscribe(listener);

    engine.connect('session-1');
    engine.disconnect('session-1');

    expect(listener).not.toHaveBeenCalled();
  });

  it('duplicate `connect` and `disconnect` do not throw error and trigger events', () => {
    const engine = createEngine().engine;
    const listener = vi.fn();
    engine.subscribe(listener);

    engine.connect('session-1');
    expect(() => engine.connect('session-1')).not.toThrow();

    engine.disconnect('session-1');
    expect(() => engine.disconnect('session-1')).not.toThrow();
    expect(() => engine.disconnect('session-2')).not.toThrow();

    expect(listener).not.toHaveBeenCalled();
  });

  it("rejects with 'not-identified' a command that needs a role from a session without one", () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', {
      event: 'ticket.close',
      data: { ticketId: 't1' },
    });

    expect(listener).toHaveBeenCalledExactlyOnceWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'ticket.close',
          reason: 'not-identified',
        },
      },
    });
  });

  it("does not reject 'session.identify' and 'snapshot.request' from a session without a role", () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', { event: 'snapshot.request', data: null });
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: { role: 'supervisor' },
    });

    const rejections = listener.mock.calls.filter(
      ([output]) => output.event.event === 'command.rejected',
    );
    expect(rejections).toEqual([]);
  });

  it("rejects any command, including 'session.identify' and 'snapshot.request', from an unknown session with 'not-identified'", () => {
    const engine = createEngine().engine;
    const listener = vi.fn();
    engine.subscribe(listener);
    engine.handleCommand('s1', { event: 'snapshot.request', data: null });

    expect(listener).toHaveBeenLastCalledWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'snapshot.request',
          reason: 'not-identified',
        },
      },
    });

    engine.handleCommand('s1', {
      event: 'session.identify',
      data: { role: 'supervisor' },
    });

    expect(listener).toHaveBeenLastCalledWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'session.identify',
          reason: 'not-identified',
        },
      },
    });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("rejects an operator command from a supervisor with 'forbidden-for-role'", () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'supervisor',
      },
    });
    engine.handleCommand('s1', {
      event: 'ticket.close',
      data: { ticketId: '123' },
    });

    expect(listener).toHaveBeenCalledExactlyOnceWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'ticket.close',
          reason: 'forbidden-for-role',
        },
      },
    });
  });

  it("rejects a supervisor command from an operator with 'forbidden-for-role'", () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'operator',
        operatorId: 'op-1',
      },
    });
    engine.handleCommand('s1', {
      event: 'assignment.set-mode',
      data: { mode: 'manual' },
    });

    expect(listener).toHaveBeenCalledExactlyOnceWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'assignment.set-mode',
          reason: 'forbidden-for-role',
        },
      },
    });
  });

  it("rejects identifying as an unknown operator with 'operator-not-found'", () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'operator',
        operatorId: 'op-404',
      },
    });

    expect(listener).toHaveBeenCalledExactlyOnceWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'session.identify',
          reason: 'operator-not-found',
        },
      },
    });
  });

  it('leaves the session without a role after identifying as an unknown operator', () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'operator',
        operatorId: 'op-404',
      },
    });

    expect(listener).toHaveBeenLastCalledWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'session.identify',
          reason: 'operator-not-found',
        },
      },
    });

    engine.handleCommand('s1', {
      event: 'ticket.close',
      data: { ticketId: '123' },
    });

    expect(listener).toHaveBeenLastCalledWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'ticket.close',
          reason: 'not-identified',
        },
      },
    });
  });

  it('keeps the supervisor role after identifying as an unknown operator', () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'supervisor',
      },
    });
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'operator',
        operatorId: 'op-404',
      },
    });

    expect(listener).toHaveBeenLastCalledWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'session.identify',
          reason: 'operator-not-found',
        },
      },
    });

    listener.mockClear();
    engine.handleCommand('s1', {
      event: 'assignment.set-mode',
      data: { mode: 'manual' },
    });

    const rejections = listener.mock.calls.filter(
      ([output]) => output.event.event === 'command.rejected',
    );
    expect(rejections).toEqual([]);
  });

  it("emits no events on a successful 'session.identify'", () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'supervisor',
      },
    });
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'operator',
        operatorId: 'op-1',
      },
    });

    expect(listener).not.toHaveBeenCalled();
  });

  it("replaces the role on a repeated 'session.identify'", () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'operator',
        operatorId: 'op-1',
      },
    });
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'supervisor',
      },
    });

    engine.handleCommand('s1', {
      event: 'ticket.close',
      data: { ticketId: '123' },
    });

    expect(listener).toHaveBeenLastCalledWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'command.rejected',
        data: {
          command: 'ticket.close',
          reason: 'forbidden-for-role',
        },
      },
    });
  });

  it("keeps the role after a repeated 'connect'", () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', {
      event: 'session.identify',
      data: {
        role: 'supervisor',
      },
    });
    engine.connect('s1');

    engine.handleCommand('s1', {
      event: 'assignment.set-mode',
      data: { mode: 'manual' },
    });

    const rejections = listener.mock.calls.filter(
      ([output]) => output.event.event === 'command.rejected',
    );
    expect(rejections).toEqual([]);
  });
});
