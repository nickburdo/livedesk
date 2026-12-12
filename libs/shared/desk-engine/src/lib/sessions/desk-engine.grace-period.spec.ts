import { DEFAULT_ENGINE_CONFIG, EngineConfig } from '../engine-config';
import {
  assignTicket,
  CREATED_AT,
  createEngine,
  getEvents,
  identify,
  setAssignmentMode,
} from '../testing-kit/engine-test-kit';
import { EngineListener } from '../emitter/engine-emitter';
import type { Mock } from 'vitest';
import { FakeTime } from '../testing-kit/fake-time';

describe('DeskEngine GracePeriod', () => {
  function prepare(
    mode: 'auto' | 'manual',
    withAssignment: boolean,
    disconnectGraceMs = 30000,
  ) {
    const config: EngineConfig = {
      ...DEFAULT_ENGINE_CONFIG,
      operators: [
        { id: 'op-1', name: 'Anna' },
        { id: 'op-2', name: 'Boris' },
      ],
      breakChance: 0,
      ticketInterval: { minMs: 4_000, maxMs: 8_000 },
      disconnectGraceMs,
    };
    const { engine, time } = createEngine(config, [0]);
    const listener = vi.fn<EngineListener>();
    engine.subscribe(listener);
    engine.connect('s1');
    identify(engine, 's1', { role: 'supervisor' });
    if (mode === 'manual') {
      setAssignmentMode(engine, 's1', 'manual');
    }
    engine.connect('s2');
    identify(engine, 's2', { role: 'operator', operatorId: 'op-1' });
    engine.start();
    time.advance(4000);
    if (withAssignment) {
      assignTicket(engine, 's1', 't-1', 'op-1');
    }
    listener.mockClear();

    return { engine, time, listener };
  }

  function checkTicketRequeuedEvent(
    time: FakeTime,
    listener: Mock<EngineListener>,
  ) {
    time.advance(29999);

    expect(getEvents(listener, 'ticket.requeued')).toHaveLength(0);

    time.advance(1);

    expect(getEvents(listener, 'ticket.requeued')[0].event.data.id).toBe('t-1');
  }

  it('after the grace period the ticket returns to the queue and the operator goes offline', () => {
    const { engine, time, listener } = prepare('manual', true);
    engine.disconnect('s2');
    time.advance(29999);

    expect(getEvents(listener, 'ticket.requeued')).toHaveLength(0);
    expect(getEvents(listener, 'operator.status-changed')).toHaveLength(0);

    time.advance(1);

    expect(getEvents(listener, 'ticket.requeued')[0].event.data).toMatchObject({
      id: 't-1',
      status: 'waiting',
      assignedOperatorId: null,
      assignedAt: null,
      createdAt: CREATED_AT + 4000,
    });
    expect(
      getEvents(listener, 'operator.status-changed')[0].event.data,
    ).toMatchObject({
      id: 'op-1',
      status: 'offline',
      currentTicketId: null,
      idleSince: null,
    });
  });

  it('an operator who returns within the grace period keeps the ticket', () => {
    const { engine, time, listener } = prepare('manual', true);
    engine.disconnect('s2');
    time.advance(29999);
    engine.connect('s3');
    identify(engine, 's3', { role: 'operator', operatorId: 'op-1' });
    time.advance(60000);
    const snapshot = engine.getSnapshot();
    const t1 = snapshot.tickets.find((t) => t.id === 't-1');
    const op1 = snapshot.operators.find((o) => o.id === 'op-1');

    expect(getEvents(listener, 'ticket.requeued')).toHaveLength(0);
    expect(getEvents(listener, 'operator.status-changed')).toHaveLength(0);
    expect(t1?.status).toBe('in_progress');
    expect(op1?.status).toBe('busy');
  });

  it('a second session keeps the operator real', () => {
    const { engine, time, listener } = prepare('manual', true);
    engine.connect('s3');
    identify(engine, 's3', { role: 'operator', operatorId: 'op-1' });
    engine.disconnect('s2');
    time.advance(60000);
    const snapshot = engine.getSnapshot();
    const op1 = snapshot.operators.find((o) => o.id === 'op-1');

    expect(getEvents(listener, 'ticket.requeued')).toHaveLength(0);
    expect(op1?.status).toBe('busy');
  });

  it('a return within the grace period cancels it', () => {
    const { engine, time, listener } = prepare('manual', true);
    engine.disconnect('s2');
    time.advance(20000);
    engine.connect('s3');
    identify(engine, 's3', { role: 'operator', operatorId: 'op-1' });
    engine.disconnect('s3');
    checkTicketRequeuedEvent(time, listener);
  });

  it('the grace period starts when the last session closes', () => {
    const { engine, time, listener } = prepare('manual', true);
    engine.connect('s3');
    identify(engine, 's3', { role: 'operator', operatorId: 'op-1' });
    engine.disconnect('s2');
    time.advance(20000);
    engine.disconnect('s3');
    checkTicketRequeuedEvent(time, listener);
  });

  it('re-identifying as a supervisor starts the grace period', () => {
    const { engine, time, listener } = prepare('manual', true);
    identify(engine, 's2', { role: 'supervisor' });
    time.advance(30000);

    expect(getEvents(listener, 'ticket.requeued')[0].event.data.id).toBe('t-1');
    expect(
      getEvents(listener, 'operator.status-changed')[0].event.data,
    ).toMatchObject({
      id: 'op-1',
      status: 'offline',
    });
  });

  it('re-identifying as another operator starts the grace period', () => {
    const { engine, time, listener } = prepare('manual', true);
    identify(engine, 's2', { role: 'operator', operatorId: 'op-2' });
    time.advance(30000);

    expect(getEvents(listener, 'ticket.requeued')[0].event.data.id).toBe('t-1');
    expect(
      getEvents(listener, 'operator.status-changed')[0].event.data,
    ).toMatchObject({
      id: 'op-1',
      status: 'offline',
    });
  });

  it('a supervisor disconnect starts no grace period', () => {
    const { engine, time, listener } = prepare('manual', true);
    engine.disconnect('s1');
    time.advance(60000);
    const snapshot = engine.getSnapshot();
    const op1 = snapshot.operators.find((o) => o.id === 'op-1');

    expect(getEvents(listener, 'ticket.requeued')).toHaveLength(0);
    expect(op1?.status).toBe('busy');
  });

  it('an online operator goes offline after the grace period and the simulation returns them', () => {
    const { engine, time, listener } = prepare('manual', false);
    engine.disconnect('s2');
    time.advance(30000);

    expect(getEvents(listener, 'ticket.requeued')).toHaveLength(0);
    expect(
      getEvents(listener, 'operator.status-changed')[0].event.data,
    ).toMatchObject({
      id: 'op-1',
      status: 'offline',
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
    });
  });

  it('an operator who was already offline sends no event and the simulation returns them', () => {
    const { engine, time, listener } = prepare('manual', false);
    engine.handleCommand('s2', {
      event: 'operator.set-status',
      data: { status: 'offline' },
    });
    listener.mockClear();
    engine.disconnect('s2');
    time.advance(30000);

    expect(getEvents(listener, 'operator.status-changed')).toHaveLength(0);

    time.advance(20000);

    expect(
      getEvents(listener, 'operator.status-changed')[0].event.data,
    ).toMatchObject({
      id: 'op-1',
      status: 'online',
    });
  });

  it('the requeued ticket is auto-assigned', () => {
    const { engine, time, listener } = prepare('auto', false, 2000);
    engine.disconnect('s2');
    time.advance(2000);

    expect(getEvents(listener, 'ticket.assigned')[0].event.data).toMatchObject({
      id: 't-1',
      assignedOperatorId: 'op-2',
    });
  });

  it('the simulation does not touch an operator during the grace period', () => {
    const { engine, time, listener } = prepare('manual', false);
    assignTicket(engine, 's1', 't-1', 'op-2');
    engine.connect('s3');
    identify(engine, 's3', { role: 'operator', operatorId: 'op-2' });
    engine.disconnect('s3');
    time.advance(15000);

    expect(getEvents(listener, 'ticket.closed')).toHaveLength(0);

    time.advance(15000);

    expect(getEvents(listener, 'ticket.requeued')[0].event.data.id).toBe('t-1');
  });

  it('stop() cancels the grace period', () => {
    const { engine, time, listener } = prepare('manual', true);
    engine.disconnect('s2');
    engine.stop();
    time.advance(60000);

    expect(getEvents(listener, 'ticket.requeued')).toHaveLength(0);
    expect(getEvents(listener, 'operator.status-changed')).toHaveLength(0);
  });

  it('an operator in the grace period gets no ticket from auto-assign', () => {
    const { engine, listener } = prepare('manual', false);
    engine.disconnect('s2');
    setAssignmentMode(engine, 's1', 'auto');

    expect(getEvents(listener, 'ticket.assigned')[0].event.data).toMatchObject({
      id: 't-1',
      assignedOperatorId: 'op-2',
    });
  });

  it('an operator who returns within the grace period gets a waiting ticket', () => {
    const { engine, time, listener } = prepare('manual', false);
    engine.disconnect('s2');
    assignTicket(engine, 's1', 't-1', 'op-2');
    setAssignmentMode(engine, 's1', 'auto');
    listener.mockClear();
    time.advance(4000);

    expect(getEvents(listener, 'ticket.assigned')).toHaveLength(0);

    engine.connect('s3');
    identify(engine, 's3', { role: 'operator', operatorId: 'op-1' });

    expect(getEvents(listener, 'ticket.assigned')[0].event.data).toMatchObject({
      id: 't-2',
      assignedOperatorId: 'op-1',
    });
  });
});
