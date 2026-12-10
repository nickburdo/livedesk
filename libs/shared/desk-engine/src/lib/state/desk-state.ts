import { AssignmentMode, Operator, Snapshot, Ticket } from '@livedesk/models';
import { OperatorSeed } from '../engine-config';

export class DeskState {
  private readonly tickets = new Map<string, Ticket>();
  private readonly operators = new Map<string, Operator>();
  private assignmentMode: AssignmentMode = 'auto';
  private readonly closedTicketIds: string[] = [];

  constructor(
    operators: readonly OperatorSeed[],
    now: number,
    private readonly closedTicketsLimit: number,
  ) {
    for (const seed of operators) {
      this.operators.set(seed.id, {
        id: seed.id,
        name: seed.name,
        status: 'online',
        currentTicketId: null,
        idleSince: now,
      });
    }
  }

  public getSnapshot(): Snapshot {
    return {
      tickets: [...this.tickets.values()],
      operators: [...this.operators.values()],
      assignmentMode: this.assignmentMode,
    };
  }

  public hasOperator(operatorId: string): boolean {
    return this.operators.has(operatorId);
  }

  public getOperator(operatorId: string): Operator | undefined {
    return this.operators.get(operatorId);
  }

  public setOperator(operator: Operator): void {
    this.operators.set(operator.id, operator);
  }

  public getTicket(ticketId: string): Ticket | undefined {
    return this.tickets.get(ticketId);
  }

  public setTicket(ticket: Ticket): void {
    this.tickets.set(ticket.id, ticket);

    if (ticket.status === 'closed') {
      this.closedTicketIds.push(ticket.id);
      if (this.closedTicketIds.length > this.closedTicketsLimit) {
        const idToDelete = this.closedTicketIds.shift();
        this.tickets.delete(idToDelete ?? '');
      }
    }
  }

  public getAssignmentMode(): AssignmentMode {
    return this.assignmentMode;
  }

  public setAssignmentMode(assignmentMode: AssignmentMode): void {
    this.assignmentMode = assignmentMode;
  }

  public addTicket(ticket: Ticket): void {
    this.tickets.set(ticket.id, ticket);
  }
}
