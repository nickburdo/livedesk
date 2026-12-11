import { CommandContext, CommandData } from './command-context';
import { SessionId } from '../emitter/engine-emitter';
import { autoAssign } from '../assignment/auto-assign';
import { closeAssignedTicket } from './close-assigned-ticket';

export function ticketClose(
  ctx: CommandContext,
  sessionId: SessionId,
  { ticketId }: CommandData<'ticket.close'>,
): void {
  const { state, sessions, reject } = ctx;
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

  closeAssignedTicket(ctx, { ticket, operator }, 'online');
  autoAssign(ctx);
}
