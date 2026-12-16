import { EntityState } from '@ngrx/entity';
import { Operator, Ticket, TicketPriority } from '@livedesk/models';
import {
  initialQueueState,
  operatorsAdapter,
  ticketsAdapter,
} from './queue-state';
import { createFeature, createReducer, createSelector, on } from '@ngrx/store';
import {
  ConnectionActions,
  NotificationActions,
  SocketActions,
} from './queue-actions';

export interface OperatorWithTicket {
  readonly operator: Operator;
  readonly ticket: Ticket | null;
}

const CLOSED_TICKET_LIMIT = 200;
const PRIORITY_RANK: Readonly<Record<TicketPriority, number>> = {
  high: 0,
  normal: 1,
  low: 2,
};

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

function compareWaiting(a: Ticket, b: Ticket): number {
  return (
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
    a.createdAt - b.createdAt
  );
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
  extraSelectors: ({
    selectTickets,
    selectOperators,
    selectConnectionState,
  }) => {
    const {
      selectAll: selectAllTickets,
      selectEntities: selectTicketEntities,
    } = ticketsAdapter.getSelectors(selectTickets);
    const {
      selectAll: selectAllOperators,
      selectEntities: selectOperatorEntities,
    } = operatorsAdapter.getSelectors(selectOperators);
    const selectWaitingTickets = createSelector(selectAllTickets, (tickets) =>
      tickets.filter((t) => t.status === 'waiting').sort(compareWaiting),
    );
    const selectInProgressTickets = createSelector(
      selectAllTickets,
      (tickets) =>
        tickets
          .filter((t) => t.status === 'in_progress')
          .sort((a, b) => (a.assignedAt ?? 0) - (b.assignedAt ?? 0)),
    );
    const selectClosedCount = createSelector(
      selectAllTickets,
      (tickets) => tickets.filter((t) => t.status === 'closed').length,
    );
    const selectOperatorsWithTickets = createSelector(
      selectAllOperators,
      selectTicketEntities,
      (operators, ticketEntities): OperatorWithTicket[] => {
        return operators.map((o) => ({
          operator: o,
          ticket: o.currentTicketId
            ? (ticketEntities[o.currentTicketId] ?? null)
            : null,
        }));
      },
    );
    const selectFreeOperatorCount = createSelector(
      selectAllOperators,
      (operators) => operators.filter((o) => o.status === 'online').length,
    );
    const selectIsConnected = createSelector(
      selectConnectionState,
      (connectionState) => connectionState === 'connected',
    );

    return {
      selectAllTickets,
      selectTicketEntities,
      selectWaitingTickets,
      selectInProgressTickets,
      selectOperatorsWithTickets,
      selectClosedCount,
      selectAllOperators,
      selectOperatorEntities,
      selectFreeOperatorCount,
      selectIsConnected,
    };
  },
});

export function selectTicketOfOperator(operatorId: string) {
  return createSelector(
    queueFeature.selectOperatorEntities,
    queueFeature.selectTicketEntities,
    (operators, tickets) => {
      const operator = operators[operatorId];
      const ticketId = operator?.currentTicketId;
      return ticketId ? (tickets[ticketId] ?? null) : null;
    },
  );
}
