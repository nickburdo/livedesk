import { CommandContext, CommandData } from './command-context';
import { SessionId } from '../engine-emitter';
import { Operator, Ticket } from '@livedesk/models';

export function ticketAssign(
  { state, clock, emit, reject }: CommandContext,
  sessionId: SessionId,
  { ticketId, operatorId }: CommandData<'ticket.assign'>,
): void {
  const operator = state.getOperator(operatorId);
  const ticket = state.getTicket(ticketId);

  if (!operator) {
    reject(sessionId, 'ticket.assign', 'operator-not-found');
    return;
  }
  if (!ticket) {
    reject(sessionId, 'ticket.assign', 'ticket-not-found');
    return;
  }
  if (ticket.status !== 'waiting') {
    reject(sessionId, 'ticket.assign', 'ticket-not-waiting');
    return;
  }
  if (operator.status !== 'online') {
    reject(sessionId, 'ticket.assign', 'operator-not-online');
    return;
  }

  const updatedTicket: Ticket = {
    ...ticket,
    status: 'in_progress',
    assignedOperatorId: operatorId,
    assignedAt: clock.now(),
  };
  const updatedOperator: Operator = {
    ...operator,
    status: 'busy',
    currentTicketId: ticketId,
    idleSince: null,
  };

  state.setTicket(updatedTicket);
  state.setOperator(updatedOperator);

  emit({
    recipient: { kind: 'all' },
    event: { event: 'ticket.assigned', data: updatedTicket },
  });
  emit({
    recipient: { kind: 'all' },
    event: { event: 'operator.status-changed', data: updatedOperator },
  });
}
