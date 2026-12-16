import { EntityState } from '@ngrx/entity';
import { Ticket } from '@livedesk/models';
import {
  initialQueueState,
  operatorsAdapter,
  ticketsAdapter,
} from './queue-state';
import { createFeature, createReducer, on } from '@ngrx/store';
import {
  ConnectionActions,
  NotificationActions,
  SocketActions,
} from './queue-actions';

const CLOSED_TICKET_LIMIT = 200;

function keepLastClosed(tickets: EntityState<Ticket>): EntityState<Ticket> {
  const closedTickets = ticketsAdapter
    .getSelectors()
    .selectAll(tickets)
    .filter((t) => t.status === 'closed');

  if (closedTickets.length <= CLOSED_TICKET_LIMIT) {
    return tickets;
  }

  closedTickets.sort((a, b) => (a.closedAt ?? 0) - (b.closedAt ?? 0));
  const oldestIds = closedTickets
    .slice(0, closedTickets.length - CLOSED_TICKET_LIMIT)
    .map((t) => t.id);

  return ticketsAdapter.removeMany(oldestIds, tickets);
}

export const queueFeature = createFeature({
  name: 'queue',
  reducer: createReducer(
    initialQueueState,

    on(SocketActions.snapshotReceived, (state, { snapshot }) => ({
      ...state,
      tickets: ticketsAdapter.setAll([...snapshot.tickets], state.tickets),
      operators: operatorsAdapter.setAll(
        [...snapshot.operators],
        state.operators,
      ),
      assignmentMode: snapshot.assignmentMode,
      synced: true,
    })),

    on(
      SocketActions.ticketCreated,
      SocketActions.ticketAssigned,
      SocketActions.ticketRequeued,
      (state, { ticket }) => ({
        ...state,
        tickets: ticketsAdapter.setOne(ticket, state.tickets),
      }),
    ),

    on(SocketActions.ticketClosed, (state, { ticket }) => ({
      ...state,
      tickets: keepLastClosed(ticketsAdapter.setOne(ticket, state.tickets)),
    })),

    on(SocketActions.operatorStatusChanged, (state, { operator }) => ({
      ...state,
      operators: operatorsAdapter.setOne(operator, state.operators),
    })),

    on(SocketActions.assignmentModeChanged, (state, { mode }) => ({
      ...state,
      assignmentMode: mode,
    })),

    on(SocketActions.commandRejected, (state, { rejection }) => ({
      ...state,
      lastRejection: rejection,
    })),

    on(ConnectionActions.stateChanged, (state, { state: connectionState }) => ({
      ...state,
      connectionState,
      synced: connectionState === 'connected' && state.synced,
    })),

    on(NotificationActions.rejectionDismissed, (state) => ({
      ...state,
      lastRejection: null,
    })),
  ),
});
