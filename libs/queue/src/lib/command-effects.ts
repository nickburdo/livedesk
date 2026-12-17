import { Actions, createEffect, ofType } from '@ngrx/effects';
import { inject } from '@angular/core';
import { OperatorPanelActions, QueuePageActions } from './queue-actions';
import { SocketTransport } from '@livedesk/realtime';
import { tap } from 'rxjs';

export const assignTicket = createEffect(
  (actions$ = inject(Actions), transport = inject(SocketTransport)) =>
    actions$.pipe(
      ofType(QueuePageActions.assignTicket),
      tap(({ ticketId, operatorId }) =>
        transport.send({
          event: 'ticket.assign',
          data: { ticketId, operatorId },
        }),
      ),
    ),
  { functional: true, dispatch: false },
);

export const setAssignmentMode = createEffect(
  (actions$ = inject(Actions), transport = inject(SocketTransport)) =>
    actions$.pipe(
      ofType(QueuePageActions.setAssignmentMode),
      tap(({ mode }) =>
        transport.send({
          event: 'assignment.set-mode',
          data: { mode },
        }),
      ),
    ),
  { functional: true, dispatch: false },
);

export const closeTicket = createEffect(
  (actions$ = inject(Actions), transport = inject(SocketTransport)) =>
    actions$.pipe(
      ofType(OperatorPanelActions.closeTicket),
      tap(({ ticketId }) =>
        transport.send({
          event: 'ticket.close',
          data: { ticketId },
        }),
      ),
    ),
  { functional: true, dispatch: false },
);

export const setOperatorStatus = createEffect(
  (actions$ = inject(Actions), transport = inject(SocketTransport)) =>
    actions$.pipe(
      ofType(OperatorPanelActions.setStatus),
      tap(({ status }) =>
        transport.send({
          event: 'operator.set-status',
          data: { status },
        }),
      ),
    ),
  { functional: true, dispatch: false },
);
