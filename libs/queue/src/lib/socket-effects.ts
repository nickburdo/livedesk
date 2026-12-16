import { ServerEvent } from '@livedesk/models';
import { Action } from '@ngrx/store';
import { SocketActions } from './queue-actions';
import { createEffect } from '@ngrx/effects';
import { SocketTransport } from '@livedesk/realtime';
import { inject } from '@angular/core';
import { map } from 'rxjs';

function toSocketAction(message: ServerEvent): Action {
  switch (message.event) {
    case 'snapshot':
      return SocketActions.snapshotReceived({ snapshot: message.data });
    case 'ticket.created':
      return SocketActions.ticketCreated({ ticket: message.data });
    case 'ticket.assigned':
      return SocketActions.ticketAssigned({ ticket: message.data });
    case 'ticket.requeued':
      return SocketActions.ticketRequeued({ ticket: message.data });
    case 'ticket.closed':
      return SocketActions.ticketClosed({ ticket: message.data });
    case 'operator.status-changed':
      return SocketActions.operatorStatusChanged({ operator: message.data });
    case 'assignment.mode-changed':
      return SocketActions.assignmentModeChanged({ mode: message.data.mode });
    case 'command.rejected':
      return SocketActions.commandRejected({ rejection: message.data });
    default: {
      const unexpected: never = message;
      throw new Error(`Unknown server event: ${JSON.stringify(unexpected)}`);
    }
  }
}

export const socketEvents = createEffect(
  (transport = inject(SocketTransport)) =>
    transport.events$.pipe(map(toSocketAction)),
  { functional: true },
);
