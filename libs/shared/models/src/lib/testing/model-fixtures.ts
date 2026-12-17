import { Operator } from '../operator';
import { Snapshot } from '../snapshot';
import { Ticket } from '../ticket';

export function makeTicket(
  overrides: Partial<Ticket> & { id: string },
): Ticket {
  return {
    customerName: 'Customer',
    channel: 'chat',
    priority: 'normal',
    status: 'waiting',
    createdAt: 0,
    assignedOperatorId: null,
    assignedAt: null,
    closedAt: null,
    ...overrides,
  };
}

export function makeOperator(
  overrides: Partial<Operator> & { id: string },
): Operator {
  return {
    name: 'Operator',
    status: 'online',
    currentTicketId: null,
    idleSince: 0,
    ...overrides,
  };
}

export function makeSnapshot(overrides: Partial<Snapshot>): Snapshot {
  return {
    tickets: [],
    operators: [],
    assignmentMode: 'auto',
    ...overrides,
  };
}
