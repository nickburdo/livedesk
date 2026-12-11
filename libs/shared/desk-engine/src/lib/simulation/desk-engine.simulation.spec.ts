import {
  assignTicket,
  getEvents,
  identify,
  setAssignmentMode,
  startAndConnect,
} from '../testing-kit/engine-test-kit';
import { DEFAULT_ENGINE_CONFIG } from '../engine-config';

describe('DeskEngine simulation', () => {
  function prepare(breakChance: number, mode: 'manual' | 'auto') {
    const { engine, listener, time } = startAndConnect('s1', [0], {
      ...DEFAULT_ENGINE_CONFIG,
      operators: [
        { id: 'op-1', name: 'Anna' },
        { id: 'op-2', name: 'Boris' },
      ],
      breakChance,
      // 4000 ms so that closes and returns never coincide with a new ticket
      ticketInterval: { minMs: 4000, maxMs: 8000 },
    });
    identify(engine, 's1', { role: 'supervisor' });
    if (mode === 'manual') {
      setAssignmentMode(engine, 's1', 'manual');
    }
    engine.start();
    time.advance(4000);
    if (mode === 'manual') {
      assignTicket(engine, 's1', 't-1', 'op-1');
    }
    listener.mockClear();

    return { engine, listener, time };
  }

  it('a virtual operator closes the ticket after handlingTime', () => {
    const { listener, time } = prepare(0, 'manual');
    time.advance(14999);

    expect(getEvents(listener, 'ticket.closed')).toHaveLength(0);

    time.advance(1);

    expect(getEvents(listener, 'ticket.closed')[0].event.data).toMatchObject({
      id: 't-1',
      closedAt: time.now(),
    });
    expect(
      getEvents(listener, 'operator.status-changed')[0].event.data,
    ).toMatchObject({
      id: 'op-1',
      status: 'online',
      currentTicketId: null,
      idleSince: time.now(),
    });
  });

  it('a virtual operator takes a break after a close', () => {
    const { listener, time } = prepare(1, 'manual');
    time.advance(15000);

    expect(getEvents(listener, 'ticket.closed')[0].event.data.id).toBe('t-1');
    expect(getEvents(listener, 'operator.status-changed')).toHaveLength(1);
    expect(
      getEvents(listener, 'operator.status-changed')[0].event.data,
    ).toMatchObject({
      id: 'op-1',
      status: 'break',
      currentTicketId: null,
      idleSince: null,
    });

    listener.mockClear();
    time.advance(19999);

    expect(getEvents(listener, 'operator.status-changed')).toHaveLength(0);

    time.advance(1);

    expect(
      getEvents(listener, 'operator.status-changed')[0].event.data,
    ).toMatchObject({
      id: 'op-1',
      status: 'online',
      idleSince: time.now(),
    });
  });

  it('after a close in auto mode the operator gets a waiting ticket', () => {
    const { listener, time } = prepare(0, 'auto');
    time.advance(4000); // 8000: t-2 goes to op-2, both operators busy
    listener.mockClear();
    time.advance(11000); // 19000: op-1 closes t-1

    expect(getEvents(listener, 'ticket.closed')[0].event.data.id).toBe('t-1');
    expect(getEvents(listener, 'ticket.assigned')).toHaveLength(1);
    expect(getEvents(listener, 'ticket.assigned')[0].event.data).toMatchObject({
      id: 't-3',
      assignedOperatorId: 'op-1',
    });
  });

  it('a return from a break in auto mode gets a waiting ticket', () => {
    const { listener, time } = prepare(1, 'auto');
    time.advance(4000); // 8000: t-2 goes to op-2, both operators busy
    time.advance(11000); // 19000: op-1 closes t-1 and takes a break
    listener.mockClear();
    time.advance(20000); // 39000: op-1 returns to online

    expect(getEvents(listener, 'ticket.assigned')).toHaveLength(1);
    expect(getEvents(listener, 'ticket.assigned')[0].event.data).toMatchObject({
      id: 't-3',
      assignedOperatorId: 'op-1',
    });
  });

  it('the simulation does not close the ticket of an operator who became real', () => {
    const { engine, listener, time } = prepare(0, 'manual');
    engine.connect('s2');
    identify(engine, 's2', { role: 'operator', operatorId: 'op-1' });
    time.advance(15000);
    const snapshot = engine.getSnapshot();
    const t1 = snapshot.tickets.find((t) => t.id === 't-1');
    const op1 = snapshot.operators.find((op) => op.id === 'op-1');

    expect(getEvents(listener, 'ticket.closed')).toHaveLength(0);
    expect(t1?.status).toBe('in_progress');
    expect(op1?.status).toBe('busy');
  });

  it('the break of an operator who became real does not end by timer', () => {
    const { engine, listener, time } = prepare(1, 'manual');
    time.advance(15000);
    engine.connect('s2');
    identify(engine, 's2', { role: 'operator', operatorId: 'op-1' });
    listener.mockClear();
    time.advance(20000);
    const snapshot = engine.getSnapshot();
    const op1 = snapshot.operators.find((op) => op.id === 'op-1');

    expect(getEvents(listener, 'operator.status-changed')).toHaveLength(0);
    expect(op1?.status).toBe('break');
  });

  it('stop() cancels the work timer and start() sets it again', () => {
    const { engine, listener, time } = prepare(0, 'manual');
    engine.stop();
    time.advance(60000);

    expect(getEvents(listener, 'ticket.closed')).toHaveLength(0);
    engine.start();

    time.advance(14999);

    expect(getEvents(listener, 'ticket.closed')).toHaveLength(0);

    time.advance(1);

    expect(getEvents(listener, 'ticket.closed')[0].event.data.id).toBe('t-1');
  });

  it('stop() cancels the return timer and start() sets it again', () => {
    const { engine, listener, time } = prepare(1, 'manual');
    time.advance(15000);
    listener.mockClear();
    engine.stop();
    time.advance(60000);

    expect(getEvents(listener, 'operator.status-changed')).toHaveLength(0);

    engine.start();
    time.advance(20000);

    expect(
      getEvents(listener, 'operator.status-changed')[0].event.data,
    ).toMatchObject({
      id: 'op-1',
      status: 'online',
    });
  });
});
