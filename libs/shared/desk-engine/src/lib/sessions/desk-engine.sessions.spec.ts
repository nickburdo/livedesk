import {
  createEngine,
  getEvents,
  identify,
  rejectEvent,
  startAndConnect,
} from '../testing-kit/engine-test-kit';

describe('DeskEngine session', () => {
  it('`connect` and `disconnect` do not trigger events', () => {
    const { engine, listener } = startAndConnect('session-1');
    engine.disconnect('session-1');

    expect(listener).not.toHaveBeenCalled();
  });

  it('duplicate `connect` and `disconnect` do not throw error and trigger events', () => {
    const { engine, listener } = startAndConnect('session-1');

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

    expect(listener).toHaveBeenCalledExactlyOnceWith(
      rejectEvent('s1', 'ticket.close', 'not-identified'),
    );
  });

  it("does not reject 'session.identify' and 'snapshot.request' from a session without a role", () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', { event: 'snapshot.request', data: null });
    identify(engine, 's1', { role: 'supervisor' });

    expect(getEvents(listener, 'command.rejected')).toEqual([]);
  });

  it("rejects any command, including 'session.identify' and 'snapshot.request', from an unknown session with 'not-identified'", () => {
    const engine = createEngine().engine;
    const listener = vi.fn();
    engine.subscribe(listener);
    engine.handleCommand('s1', { event: 'snapshot.request', data: null });

    expect(listener).toHaveBeenLastCalledWith(
      rejectEvent('s1', 'snapshot.request', 'not-identified'),
    );

    identify(engine, 's1', { role: 'supervisor' });

    expect(listener).toHaveBeenLastCalledWith(
      rejectEvent('s1', 'session.identify', 'not-identified'),
    );
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("rejects an operator command from a supervisor with 'forbidden-for-role'", () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'supervisor' });
    engine.handleCommand('s1', {
      event: 'ticket.close',
      data: { ticketId: '123' },
    });

    expect(listener).toHaveBeenCalledExactlyOnceWith(
      rejectEvent('s1', 'ticket.close', 'forbidden-for-role'),
    );
  });

  it("rejects a supervisor command from an operator with 'forbidden-for-role'", () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'operator', operatorId: 'op-1' });
    engine.handleCommand('s1', {
      event: 'assignment.set-mode',
      data: { mode: 'manual' },
    });

    expect(listener).toHaveBeenCalledExactlyOnceWith(
      rejectEvent('s1', 'assignment.set-mode', 'forbidden-for-role'),
    );
  });

  it("rejects identifying as an unknown operator with 'operator-not-found'", () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'operator', operatorId: 'op-404' });

    expect(listener).toHaveBeenCalledExactlyOnceWith(
      rejectEvent('s1', 'session.identify', 'operator-not-found'),
    );
  });

  it('leaves the session without a role after identifying as an unknown operator', () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'operator', operatorId: 'op-404' });

    expect(listener).toHaveBeenLastCalledWith(
      rejectEvent('s1', 'session.identify', 'operator-not-found'),
    );

    engine.handleCommand('s1', {
      event: 'ticket.close',
      data: { ticketId: '123' },
    });

    expect(listener).toHaveBeenLastCalledWith(
      rejectEvent('s1', 'ticket.close', 'not-identified'),
    );
  });

  it('keeps the supervisor role after identifying as an unknown operator', () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'supervisor' });
    identify(engine, 's1', { role: 'operator', operatorId: 'op-404' });

    expect(listener).toHaveBeenLastCalledWith(
      rejectEvent('s1', 'session.identify', 'operator-not-found'),
    );

    listener.mockClear();
    engine.handleCommand('s1', {
      event: 'assignment.set-mode',
      data: { mode: 'manual' },
    });

    expect(getEvents(listener, 'command.rejected')).toEqual([]);
  });

  it("emits no events on a successful 'session.identify'", () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'supervisor' });
    identify(engine, 's1', { role: 'operator', operatorId: 'op-1' });

    expect(listener).not.toHaveBeenCalled();
  });

  it("replaces the role on a repeated 'session.identify'", () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'operator', operatorId: 'op-1' });
    identify(engine, 's1', { role: 'supervisor' });

    engine.handleCommand('s1', {
      event: 'ticket.close',
      data: { ticketId: '123' },
    });

    expect(listener).toHaveBeenLastCalledWith(
      rejectEvent('s1', 'ticket.close', 'forbidden-for-role'),
    );
  });

  it("keeps the role after a repeated 'connect'", () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'supervisor' });
    engine.connect('s1');

    engine.handleCommand('s1', {
      event: 'assignment.set-mode',
      data: { mode: 'manual' },
    });

    expect(getEvents(listener, 'command.rejected')).toEqual([]);
  });
});
