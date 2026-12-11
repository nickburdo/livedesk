import {
  getAllEvents,
  getEvents,
  startAndGenerateTicket,
} from '../testing-kit/engine-test-kit';
import { OperatorStatus } from '@livedesk/models';

describe('DeskEngine operator.set-status', () => {
  const CHANGE_STATUS_CASES: { status: Exclude<OperatorStatus, 'busy'> }[] = [
    { status: 'break' },
    { status: 'offline' },
  ];

  it.each(CHANGE_STATUS_CASES)(
    'a change to $status sends one event to all',
    ({ status }) => {
      const { engine, listener } = startAndGenerateTicket();
      engine.handleCommand('s2', {
        event: 'operator.set-status',
        data: { status },
      });
      const result = getAllEvents(listener);
      const operator = engine
        .getSnapshot()
        .operators.find((operator) => operator.id === 'op-1');

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        event: {
          data: operator,
          event: 'operator.status-changed',
        },
        recipient: {
          kind: 'all',
        },
      });
      expect(operator).toMatchObject({
        status,
        currentTicketId: null,
        idleSince: null,
      });
    },
  );

  it('a return to online sets idleSince', () => {
    const { engine, listener, time } = startAndGenerateTicket();
    engine.handleCommand('s2', {
      event: 'operator.set-status',
      data: { status: 'break' },
    });
    time.advance(1000);
    listener.mockClear();
    engine.handleCommand('s2', {
      event: 'operator.set-status',
      data: { status: 'online' },
    });
    const result = getAllEvents(listener);
    const operator = engine
      .getSnapshot()
      .operators.find((operator) => operator.id === 'op-1');

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      event: {
        data: operator,
        event: 'operator.status-changed',
      },
      recipient: {
        kind: 'all',
      },
    });
    expect(operator).toMatchObject({
      status: 'online',
      currentTicketId: null,
      idleSince: time.now(),
    });
  });

  it('the same status changes nothing', () => {
    const { engine, listener } = startAndGenerateTicket();
    engine.handleCommand('s2', {
      event: 'operator.set-status',
      data: { status: 'online' },
    });

    expect(listener).not.toHaveBeenCalled();
  });

  it('rejects a busy operator', () => {
    const { engine, listener } = startAndGenerateTicket();
    engine.handleCommand('s1', {
      event: 'ticket.assign',
      data: { ticketId: 't-1', operatorId: 'op-1' },
    });
    const before = engine.getSnapshot();
    engine.handleCommand('s2', {
      event: 'operator.set-status',
      data: { status: 'break' },
    });
    const result = getEvents(listener, 'command.rejected');

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      event: {
        data: {
          reason: 'operator-busy',
        },
        event: 'command.rejected',
      },
      recipient: {
        kind: 'session',
        sessionId: 's2',
      },
    });
    expect(engine.getSnapshot()).toEqual(before);
  });
});
