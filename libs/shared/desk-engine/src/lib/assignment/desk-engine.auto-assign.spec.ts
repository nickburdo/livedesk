import {
  closeTicket,
  getAllEvents,
  identify,
  setAssignmentMode,
  startAndConnect,
} from '../testing-kit/engine-test-kit';
import { DEFAULT_ENGINE_CONFIG } from '../engine-config';
import { EngineEvent } from '../emitter/engine-emitter';

describe('DeskEngine auto-assign', () => {
  function prepare() {
    const { engine, listener, time } = startAndConnect('s1', [0], {
      ...DEFAULT_ENGINE_CONFIG,
      operators: [
        { id: 'op-1', name: 'Anna' },
        { id: 'op-2', name: 'Boris' },
      ],
    });
    identify(engine, 's1', { role: 'supervisor' });
    engine.connect('s2');
    identify(engine, 's2', { role: 'operator', operatorId: 'op-1' });
    engine.connect('s3');
    identify(engine, 's3', { role: 'operator', operatorId: 'op-2' });

    return { engine, listener, time };
  }

  function expectAssignment(
    assignment: EngineEvent,
    changeStatus: EngineEvent,
    ticketId: string,
    operatorId: string,
  ) {
    expect(assignment).toMatchObject({
      event: {
        data: {
          id: ticketId,
          status: 'in_progress',
          assignedOperatorId: operatorId,
        },
        event: 'ticket.assigned',
      },
      recipient: { kind: 'all' },
    });
    expect(changeStatus).toMatchObject({
      event: {
        data: {
          id: operatorId,
          status: 'busy',
          currentTicketId: ticketId,
        },
        event: 'operator.status-changed',
      },
      recipient: { kind: 'all' },
    });
  }

  it('assigns a new ticket in auto mode', () => {
    const { engine, listener, time } = prepare();
    engine.start();
    time.advance(3000);
    const [create, assign, changeStatus] = getAllEvents(listener);

    expect(create).toMatchObject({
      event: {
        data: {
          id: 't-1',
        },
        event: 'ticket.created',
      },
      recipient: { kind: 'all' },
    });
    expectAssignment(assign, changeStatus, 't-1', 'op-1');
  });

  it('does not assign in manual mode', () => {
    const { engine, listener, time } = prepare();
    setAssignmentMode(engine, 's1', 'manual');
    listener.mockClear();
    engine.start();
    time.advance(3000);
    const result = getAllEvents(listener);
    const snapshot = engine.getSnapshot();
    const t1 = snapshot.tickets.find((t) => t.id === 't-1');

    expect(result).toHaveLength(1);
    expect(result[0].event.event).toBe('ticket.created');
    expect(t1?.status).toBe('waiting');
  });

  it('switching to auto assigns waiting tickets', () => {
    const { engine, listener, time } = prepare();
    setAssignmentMode(engine, 's1', 'manual');
    engine.start();
    time.advance(9000);
    listener.mockClear();
    const snapshot = engine.getSnapshot();

    expect(snapshot.tickets).toMatchObject([
      { id: 't-1', status: 'waiting' },
      { id: 't-2', status: 'waiting' },
      { id: 't-3', status: 'waiting' },
    ]);

    setAssignmentMode(engine, 's1', 'auto');
    const [modeChange, assignment1, changeStatus1, assignment2, changeStatus2] =
      getAllEvents(listener);

    expect(modeChange.event.event).toBe('assignment.mode-changed');
    expectAssignment(assignment1, changeStatus1, 't-1', 'op-1');
    expectAssignment(assignment2, changeStatus2, 't-2', 'op-2');
  });

  it('a closed ticket frees the operator for a waiting ticket', () => {
    const { engine, listener, time } = prepare();
    engine.start();
    time.advance(9000);
    listener.mockClear();
    const snapshot = engine.getSnapshot();

    expect(snapshot.tickets).toMatchObject([
      { id: 't-1', assignedOperatorId: 'op-1' },
      { id: 't-2', assignedOperatorId: 'op-2' },
      { id: 't-3', status: 'waiting' },
    ]);

    closeTicket(engine, 's2', 't-1');
    const [closed, changeStatus1, assignment, changeStatus2] =
      getAllEvents(listener);

    expect(closed).toMatchObject({
      event: { data: { id: 't-1' }, event: 'ticket.closed' },
    });
    expect(changeStatus1).toMatchObject({
      event: {
        data: { id: 'op-1', status: 'online' },
        event: 'operator.status-changed',
      },
    });
    expectAssignment(assignment, changeStatus2, 't-3', 'op-1');
  });

  it('an operator back online gets a waiting ticket', () => {
    const { engine, listener, time } = prepare();
    engine.handleCommand('s2', {
      event: 'operator.set-status',
      data: { status: 'break' },
    });
    engine.start();
    time.advance(6000);
    const { tickets, operators } = engine.getSnapshot();
    const op1 = operators.find((o) => o.id === 'op-1');

    expect(tickets).toMatchObject([
      { id: 't-1', assignedOperatorId: 'op-2' },
      { id: 't-2', status: 'waiting' },
    ]);
    expect(op1?.status).toBe('break');

    listener.mockClear();
    engine.handleCommand('s2', {
      event: 'operator.set-status',
      data: { status: 'online' },
    });
    const [changeStatus1, assignment, changeStatus2] = getAllEvents(listener);

    expect(changeStatus1.event.data).toMatchObject({
      id: 'op-1',
      status: 'online',
    });
    expectAssignment(assignment, changeStatus2, 't-2', 'op-1');
  });
});
