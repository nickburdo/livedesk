import { CommandContext, CommandData } from './command-context';
import { SessionId } from '../emitter/engine-emitter';
import { Operator, Ticket } from '@livedesk/models';
import { autoAssign } from '../assignment/auto-assign';

export function ticketClose(
  ctx: CommandContext,
  sessionId: SessionId,
  { ticketId }: CommandData<'ticket.close'>,
): void {
  const { state, sessions, clock, emit, reject } = ctx;
  const session = sessions.find(sessionId);

  if (!session || session.role !== 'operator') return;

  const ticket = state.getTicket(ticketId);
  const operator = state.getOperator(session.operatorId);

  if (!ticket) {
    reject(sessionId, 'ticket.close', 'ticket-not-found');
    return;
  }

  if (!operator) return;

  if (ticket.status !== 'in_progress') {
    reject(sessionId, 'ticket.close', 'ticket-not-in-progress');
    return;
  }

  if (ticket.assignedOperatorId !== session.operatorId) {
    reject(sessionId, 'ticket.close', 'not-assigned-operator');
    return;
  }

  const updatedTicket: Ticket = {
    ...ticket,
    status: 'closed',
    closedAt: clock.now(),
  };
  const updatedOperator: Operator = {
    ...operator,
    status: 'online',
    currentTicketId: null,
    idleSince: clock.now(),
  };

  state.setTicket(updatedTicket);
  state.setOperator(updatedOperator);

  emit({
    recipient: { kind: 'all' },
    event: { event: 'ticket.closed', data: updatedTicket },
  });
  emit({
    recipient: { kind: 'all' },
    event: { event: 'operator.status-changed', data: updatedOperator },
  });

  autoAssign(ctx);
}
