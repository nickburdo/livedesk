import {
  getRejectEvent,
  getRejections,
  startAndGenerateTicket,
} from './engine-test-kit';
import { RejectionReason } from '@livedesk/models';

interface RejectCase {
  name: string;
  reason: RejectionReason;
  operator: string;
  ticket: string;
}

describe('DeskEngine ticketAssign', () => {
  it('an assignment sends two events to all', () => {
    const { engine, listener, time } = startAndGenerateTicket();

    engine.handleCommand('s1', {
      event: 'ticket.assign',
      data: { ticketId: 't-1', operatorId: 'op-1' },
    });

    const snapshot = engine.getSnapshot();
    const ticket = snapshot.tickets.find(({ id }) => id === 't-1');
    const operator = snapshot.operators.find(({ id }) => id === 'op-1');

    // The events carry the same ticket and operator the engine now stores
    expect(listener.mock.calls).toEqual([
      [
        {
          recipient: { kind: 'all' },
          event: { event: 'ticket.assigned', data: ticket },
        },
      ],
      [
        {
          recipient: { kind: 'all' },
          event: { event: 'operator.status-changed', data: operator },
        },
      ],
    ]);
    expect(ticket).toMatchObject({
      status: 'in_progress',
      assignedOperatorId: 'op-1',
      assignedAt: time.now(),
    });
    expect(operator).toMatchObject({
      status: 'busy',
      currentTicketId: 't-1',
      idleSince: null,
    });
  });

  const NOT_FOUND_CASES: RejectCase[] = [
    {
      name: 'operator',
      reason: 'operator-not-found',
      operator: 'unknown-operator',
      ticket: 't-1',
    },
    {
      name: 'ticket',
      reason: 'ticket-not-found',
      operator: 'op-1',
      ticket: 'unknown-ticket',
    },
    {
      name: 'operator and ticket',
      reason: 'operator-not-found',
      operator: 'unknown-operator',
      ticket: 'unknown-ticket',
    },
  ];
  it.each(NOT_FOUND_CASES)(
    `rejects an unknown $name`,
    ({ reason, operator, ticket }) => {
      const { engine, listener } = startAndGenerateTicket();
      const before = engine.getSnapshot();
      engine.handleCommand('s1', {
        event: 'ticket.assign',
        data: {
          ticketId: ticket,
          operatorId: operator,
        },
      });

      expect(getRejections(listener)).toEqual([
        [getRejectEvent('s1', 'ticket.assign', reason)],
      ]);
      expect(engine.getSnapshot()).toEqual(before);
    },
  );

  const REASSIGN_CASES: RejectCase[] = [
    {
      name: 'the ticket has already been assigned',
      reason: 'ticket-not-waiting',
      operator: 'op-2',
      ticket: 't-1',
    },
    {
      name: 'the operator is already busy',
      reason: 'operator-not-online',
      operator: 'op-1',
      ticket: 't-2',
    },
    {
      name: 'the ticket is reassigned to the same operator',
      reason: 'ticket-not-waiting',
      operator: 'op-1',
      ticket: 't-1',
    },
  ];
  it.each(REASSIGN_CASES)(
    `rejects if $name`,
    ({ reason, operator, ticket }) => {
      const { engine, listener, time } = startAndGenerateTicket();
      engine.handleCommand('s1', {
        event: 'ticket.assign',
        data: {
          ticketId: 't-1',
          operatorId: 'op-1',
        },
      });
      time.advance(3000);
      const before = engine.getSnapshot();
      engine.handleCommand('s1', {
        event: 'ticket.assign',
        data: {
          ticketId: ticket,
          operatorId: operator,
        },
      });

      expect(getRejections(listener)).toEqual([
        [getRejectEvent('s1', 'ticket.assign', reason)],
      ]);
      expect(engine.getSnapshot()).toEqual(before);
    },
  );
});
