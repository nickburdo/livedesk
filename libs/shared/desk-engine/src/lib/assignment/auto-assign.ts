import { Operator, Ticket } from '@livedesk/models';
import { CommandContext } from '../commands/command-context';
import { assignTicketToOperator } from './assign-ticket-to-operator';

type OperatorWithIdleSince = Operator & { idleSince: number };

export function findTicketAndOperator(
  tickets: readonly Ticket[],
  operators: readonly Operator[],
) {
  const priorityOrder: Record<Ticket['priority'], number> = {
    high: 0,
    normal: 1,
    low: 2,
  };
  const compareTickets = (a: Ticket, b: Ticket): number =>
    priorityOrder[a.priority] - priorityOrder[b.priority] ||
    a.createdAt - b.createdAt;
  const ticket: Ticket | undefined = tickets.reduce<Ticket | undefined>(
    (best, item) => {
      if (item.status !== 'waiting') return best;
      if (best === undefined || compareTickets(item, best) < 0) return item;
      return best;
    },
    undefined,
  );
  const operator: Operator | undefined = operators.reduce<
    OperatorWithIdleSince | undefined
  >((best, item) => {
    if (item.status !== 'online' || item.idleSince === null) return best;
    const candidate = item as OperatorWithIdleSince;
    if (best === undefined || candidate.idleSince < best.idleSince)
      return candidate;
    return best;
  }, undefined);

  if (ticket && operator) return { ticket, operator };

  return null;
}

export function autoAssign(ctx: CommandContext) {
  if (ctx.state.getAssignmentMode() !== 'auto') return;

  while (true) {
    const { tickets, operators } = ctx.state.getSnapshot();
    const filteredOperators = operators.filter(
      (o) => !ctx.gracePeriod.isRunning(o.id),
    );
    const result = findTicketAndOperator(tickets, filteredOperators);
    if (result === null) break;
    assignTicketToOperator(ctx, result);
  }
}
