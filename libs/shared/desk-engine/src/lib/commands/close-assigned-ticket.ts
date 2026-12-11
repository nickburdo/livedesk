import { CommandContext } from './command-context';
import { Operator, Ticket } from '@livedesk/models';

export function closeAssignedTicket(
  ctx: CommandContext,
  { ticket, operator }: { ticket: Ticket; operator: Operator },
  nextStatus: 'online' | 'break',
): void {
  const { state, clock, emit } = ctx;
  const updatedTicket: Ticket = {
    ...ticket,
    status: 'closed',
    closedAt: clock.now(),
  };
  const updatedOperator: Operator = {
    ...operator,
    status: nextStatus,
    currentTicketId: null,
    idleSince: nextStatus === 'online' ? clock.now() : null,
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
}
