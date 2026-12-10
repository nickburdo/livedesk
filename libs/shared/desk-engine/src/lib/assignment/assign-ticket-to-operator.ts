import { Operator, Ticket } from '@livedesk/models';
import { CommandContext } from '../commands/command-context';

export function assignTicketToOperator(
  { state, clock, emit }: CommandContext,
  { ticket, operator }: { ticket: Ticket; operator: Operator },
) {
  const updatedTicket: Ticket = {
    ...ticket,
    status: 'in_progress',
    assignedOperatorId: operator.id,
    assignedAt: clock.now(),
  };
  const updatedOperator: Operator = {
    ...operator,
    status: 'busy',
    currentTicketId: ticket.id,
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
