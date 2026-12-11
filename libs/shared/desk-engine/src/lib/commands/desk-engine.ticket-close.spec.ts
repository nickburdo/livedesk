import {
  assignTicket,
  closeTicket,
  getAllEvents,
  getEvents,
  identify,
  setAssignmentMode,
  startAndConnect,
} from '../testing-kit/engine-test-kit';
import { Operator, Ticket } from '@livedesk/models';
import { DEFAULT_ENGINE_CONFIG, EngineConfig } from '../engine-config';

describe('DeskEngine ticket-close', () => {
  function prepare(config: EngineConfig = DEFAULT_ENGINE_CONFIG) {
    const { engine, listener, time } = startAndConnect('s1', [0], config);
    identify(engine, 's1', { role: 'supervisor' });
    setAssignmentMode(engine, 's1', 'manual');
    engine.connect('s2');
    identify(engine, 's2', { role: 'operator', operatorId: 'op-1' });
    engine.connect('s3');
    identify(engine, 's3', { role: 'operator', operatorId: 'op-2' });
    engine.start();
    time.advance(3000);
    assignTicket(engine, 's1', 't-1', 'op-1');
    listener.mockClear();

    return { engine, listener, time };
  }

  it('a close sends two events to all', () => {
    const { engine, listener, time } = prepare();
    time.advance(1000);
    closeTicket(engine, 's2', 't-1');
    const snapshot = engine.getSnapshot();
    const ticket: Ticket | undefined = snapshot.tickets.find(
      (t) => t.id === 't-1',
    );
    const operator: Operator | undefined = snapshot.operators.find(
      (o) => o.id === 'op-1',
    );

    expect(listener).toHaveBeenCalledTimes(2);
    expect(getAllEvents(listener)).toEqual([
      {
        recipient: { kind: 'all' },
        event: { event: 'ticket.closed', data: ticket },
      },
      {
        recipient: { kind: 'all' },
        event: { event: 'operator.status-changed', data: operator },
      },
    ]);
    expect(ticket).toMatchObject({
      status: 'closed',
      closedAt: time.now(),
      assignedOperatorId: 'op-1',
      assignedAt: time.now() - 1000,
    });
    expect(operator).toMatchObject({
      status: 'online',
      currentTicketId: null,
      idleSince: time.now(),
    });
  });

  const REJECT_CASES = [
    {
      name: 'the ticket does not exist',
      before: null,
      session: 's2',
      ticketId: 't-99',
      reject: 'ticket-not-found',
    },
    {
      name: 'the ticket is waiting',
      before: 'new ticket',
      session: 's2',
      ticketId: 't-2',
      reject: 'ticket-not-in-progress',
    },
    {
      name: 'the ticket is already closed',
      before: 'close t-1',
      session: 's2',
      ticketId: 't-1',
      reject: 'ticket-not-in-progress',
    },
    {
      name: 'the ticket is assigned to another operator',
      before: null,
      session: 's3',
      ticketId: 't-1',
      reject: 'not-assigned-operator',
    },
  ];
  it.each(REJECT_CASES)(
    `rejects if $name`,
    ({ before, session, ticketId, reject }) => {
      const { engine, listener, time } = prepare();
      if (before === 'new ticket') {
        time.advance(3000);
      }
      if (before === 'close t-1') {
        closeTicket(engine, 's2', 't-1');
      }
      const snapshotBefore = engine.getSnapshot();
      closeTicket(engine, session, ticketId);

      const result = getEvents(listener, 'command.rejected');

      expect(result).toHaveLength(1);
      expect(result[0].recipient).toEqual({
        kind: 'session',
        sessionId: session,
      });
      expect(result[0].event.data.reason).toBe(reject);
      expect(engine.getSnapshot()).toEqual(snapshotBefore);
    },
  );

  it('keeps no more than closedTicketsLimit closed tickets', () => {
    const { engine, time } = prepare({
      ...DEFAULT_ENGINE_CONFIG,
      closedTicketsLimit: 2,
    });
    time.advance(9000);
    closeTicket(engine, 's2', 't-1');
    assignTicket(engine, 's1', 't-2', 'op-1');
    closeTicket(engine, 's2', 't-2');
    assignTicket(engine, 's1', 't-3', 'op-1');
    closeTicket(engine, 's2', 't-3');
    const tickets = engine.getSnapshot().tickets;
    const t1: Ticket | undefined = tickets.find((t) => t.id === 't-1');
    const t2: Ticket | undefined = tickets.find((t) => t.id === 't-2');
    const t3: Ticket | undefined = tickets.find((t) => t.id === 't-3');
    const t4: Ticket | undefined = tickets.find((t) => t.id === 't-4');

    expect(t1).toBeUndefined();
    expect(t2?.status).toBe('closed');
    expect(t3?.status).toBe('closed');
    expect(t4?.status).toBe('waiting');
  });
});
