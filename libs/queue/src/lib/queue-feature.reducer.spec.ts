import { Action } from '@ngrx/store';
import { queueFeature } from './queue-feature';
import { initialQueueState, QueueState, Rejection } from './queue-state';
import {
  makeOperator,
  makeSnapshot,
  makeTicket,
} from './testing/queue-fixtures';
import { SocketActions } from './queue-actions';

describe('queueFeature reducer', () => {
  function reduce(...actions: Action[]): QueueState {
    return actions.reduce(queueFeature.reducer, initialQueueState);
  }

  suite('Server Events', () => {
    it('a snapshot replaces tickets, operators and mode', () => {
      const ticket = makeTicket({ id: 't-old' });
      const snapshot = makeSnapshot({
        tickets: [makeTicket({ id: 't-1' })],
        operators: [makeOperator({ id: 'op-1' })],
        assignmentMode: 'manual',
      });
      const state = reduce(
        SocketActions.ticketCreated({ ticket }),
        SocketActions.snapshotReceived({ snapshot }),
      );

      expect(state.tickets.ids).toEqual(['t-1']);
      expect(state.operators.ids).toEqual(['op-1']);
      expect(state.assignmentMode).toBe('manual');
      expect(state.synced).toBeTruthy();
    });

    it('a created ticket is added', () => {
      const ticket = makeTicket({ id: 't-1' });
      const state = reduce(SocketActions.ticketCreated({ ticket }));

      expect(state.tickets.entities['t-1']).toEqual(ticket);
    });

    const ACTIONS_TABLE = [
      {
        name: 'assigned',
        action: SocketActions.ticketAssigned,
        ticket: makeTicket({
          id: 't-1',
          status: 'in_progress',
          assignedOperatorId: 'op-1',
          assignedAt: 5,
        }),
      },
      {
        name: 'requeued',
        action: SocketActions.ticketRequeued,
        ticket: makeTicket({
          id: 't-1',
          status: 'waiting',
          createdAt: 7,
        }),
      },
    ];
    it.each(ACTIONS_TABLE)(
      '$name ticket replaces the old version',
      ({ action, ticket }) => {
        const snapshot = makeSnapshot({
          tickets: [makeTicket({ id: 't-1' })],
        });
        const state = reduce(
          SocketActions.snapshotReceived({ snapshot }),
          action({ ticket }),
        );

        expect(state.tickets.entities['t-1']).toEqual(ticket);
        expect(state.tickets.ids).toEqual(['t-1']);
      },
    );

    it('a closed ticket replaces the old version', () => {
      const snapshot = makeSnapshot({
        tickets: [makeTicket({ id: 't-1', status: 'in_progress' })],
      });
      const closedTicket = makeTicket({
        id: 't-1',
        status: 'closed',
        closedAt: 9,
      });
      const state = reduce(
        SocketActions.snapshotReceived({ snapshot }),
        SocketActions.ticketClosed({ ticket: closedTicket }),
      );

      expect(state.tickets.entities['t-1']).toEqual(closedTicket);
    });

    it('only the last 200 closed tickets are kept', () => {
      const closedTickets = [
        ...Array.from({ length: 199 }, (_, i) =>
          makeTicket({ id: 'c-' + i, status: 'closed', closedAt: 10 + i }),
        ),
        makeTicket({ id: 'c-oldest', status: 'closed', closedAt: 1 }),
      ];
      const waitingTicket = makeTicket({ id: 'w-1' });
      const newTicket = makeTicket({
        id: 'c-new',
        status: 'closed',
        closedAt: 500,
      });
      const snapshot = makeSnapshot({
        tickets: [...closedTickets, waitingTicket],
      });
      const state = reduce(
        SocketActions.snapshotReceived({ snapshot }),
        SocketActions.ticketClosed({ ticket: newTicket }),
      );

      expect(state.tickets.entities['c-oldest']).toBeUndefined();
      expect(state.tickets.entities['c-new']).toBeDefined();
      expect(state.tickets.entities['w-1']).toBeDefined();
      expect(state.tickets.ids).toHaveLength(201);
    });

    it('an operator status change replaces the operator', () => {
      const snapshot = makeSnapshot({
        operators: [makeOperator({ id: 'op-1' })],
      });
      const operator = makeOperator({ id: 'op-1', status: 'break' });
      const state = reduce(
        SocketActions.snapshotReceived({ snapshot }),
        SocketActions.operatorStatusChanged({ operator }),
      );

      expect(state.operators.entities['op-1']).toEqual(operator);
    });

    it('a mode change sets the mode', () => {
      const state = reduce(
        SocketActions.assignmentModeChanged({ mode: 'manual' }),
      );

      expect(state.assignmentMode).toBe('manual');
    });

    it('a rejection is remembered', () => {
      const rejection: Rejection = {
        command: 'ticket.assign',
        reason: 'operator-not-online',
      };
      const state = reduce(SocketActions.commandRejected({ rejection }));

      expect(state.lastRejection).toEqual(rejection);
    });
  });
});
