import { CommandContext, CommandData } from './command-context';
import { SessionId } from '../emitter/engine-emitter';
import { assignTicketToOperator } from '../assignment/assign-ticket-to-operator';

export function ticketAssign(
  ctx: CommandContext,
  sessionId: SessionId,
  { ticketId, operatorId }: CommandData<'ticket.assign'>,
): void {
  const { state, reject } = ctx;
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

  assignTicketToOperator(ctx, { ticket, operator });
}
