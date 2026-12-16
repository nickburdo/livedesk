import { Subject } from 'rxjs';
import { ServerEvent } from '@livedesk/models';
import { SocketTransport } from '@livedesk/realtime';
import { socketEvents } from './socket-effects';
import { Action } from '@ngrx/store';
import {
  makeOperator,
  makeSnapshot,
  makeTicket,
} from './testing/queue-fixtures';
import { SocketActions } from './queue-actions';
import { Rejection } from './queue-state';

describe('Socket Effects', () => {
  const TICKET = makeTicket({ id: 't-1' });
  const OPERATOR = makeOperator({ id: 'op-1' });
  const SNAPSHOT = makeSnapshot({
    tickets: [TICKET],
  });
  const REJECTION: Rejection = {
    command: 'ticket.close',
    reason: 'ticket-not-found',
  };

  function prepare() {
    const events$ = new Subject<ServerEvent>();
    const transport = { events$ } as unknown as SocketTransport;
    const actions: Action[] = [];
    socketEvents(transport).subscribe((action) => actions.push(action));

    return { events$, actions };
  }

  const EVENTS_AND_ACTIONS: { message: ServerEvent; expected: Action }[] = [
    {
      message: { event: 'snapshot', data: SNAPSHOT },
      expected: SocketActions.snapshotReceived({ snapshot: SNAPSHOT }),
    },
    {
      message: { event: 'ticket.created', data: TICKET },
      expected: SocketActions.ticketCreated({ ticket: TICKET }),
    },
    {
      message: { event: 'ticket.assigned', data: TICKET },
      expected: SocketActions.ticketAssigned({ ticket: TICKET }),
    },
    {
      message: { event: 'ticket.requeued', data: TICKET },
      expected: SocketActions.ticketRequeued({ ticket: TICKET }),
    },
    {
      message: { event: 'ticket.closed', data: TICKET },
      expected: SocketActions.ticketClosed({ ticket: TICKET }),
    },
    {
      message: { event: 'operator.status-changed', data: OPERATOR },
      expected: SocketActions.operatorStatusChanged({ operator: OPERATOR }),
    },
    {
      message: { event: 'assignment.mode-changed', data: { mode: 'manual' } },
      expected: SocketActions.assignmentModeChanged({ mode: 'manual' }),
    },
    {
      message: { event: 'command.rejected', data: REJECTION },
      expected: SocketActions.commandRejected({ rejection: REJECTION }),
    },
  ];
  it.each(EVENTS_AND_ACTIONS)(
    '$message.event becomes its action',
    ({ message, expected }) => {
      const { events$, actions } = prepare();
      events$.next(message);

      expect(actions).toEqual([expected]);
    },
  );
});
