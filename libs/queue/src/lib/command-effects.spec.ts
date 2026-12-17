import { Subject } from 'rxjs';
import { Action } from '@ngrx/store';
import { SocketTransport } from '@livedesk/realtime';
import {
  assignTicket,
  closeTicket,
  setAssignmentMode,
  setOperatorStatus,
} from './command-effects';
import { OperatorPanelActions, QueuePageActions } from './queue-actions';
import { ClientCommand } from '@livedesk/models';

describe('Command-Effects', () => {
  function prepare() {
    const actions$ = new Subject<Action>();
    const send = vi.fn();
    const transport = { send } as unknown as SocketTransport;
    assignTicket(actions$, transport).subscribe();
    setAssignmentMode(actions$, transport).subscribe();
    closeTicket(actions$, transport).subscribe();
    setOperatorStatus(actions$, transport).subscribe();

    return { actions$, send };
  }

  const ACTION_COMMANDS: { action: Action; command: ClientCommand }[] = [
    {
      action: QueuePageActions.assignTicket({
        ticketId: 't-1',
        operatorId: 'op-1',
      }),
      command: {
        event: 'ticket.assign',
        data: { ticketId: 't-1', operatorId: 'op-1' },
      },
    },
    {
      action: QueuePageActions.setAssignmentMode({ mode: 'manual' }),
      command: { event: 'assignment.set-mode', data: { mode: 'manual' } },
    },
    {
      action: OperatorPanelActions.closeTicket({
        ticketId: 't-1',
      }),
      command: {
        event: 'ticket.close',
        data: { ticketId: 't-1' },
      },
    },
    {
      action: OperatorPanelActions.setStatus({
        status: 'break',
      }),
      command: {
        event: 'operator.set-status',
        data: { status: 'break' },
      },
    },
  ];
  it.each(ACTION_COMMANDS)(
    '$action.type sends $command.event',
    ({ action, command }) => {
      const { actions$, send } = prepare();
      actions$.next(action);

      expect(send).toHaveBeenCalledExactlyOnceWith(command);
    },
  );
});
