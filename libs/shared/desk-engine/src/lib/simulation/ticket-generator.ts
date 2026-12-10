import { EnginePorts, TimerId } from '../ports/ports';
import { Ticket, TicketChannel, TicketPriority } from '@livedesk/models';
import { DurationRange } from '../engine-config';
import { CommandContext } from '../commands/command-context';
import { autoAssign } from '../assignment/auto-assign';

export class TicketGenerator {
  private timerId: TimerId | null = null;
  private nextTicketNumber = 1;

  constructor(
    private readonly context: CommandContext,
    private readonly ports: EnginePorts,
    private readonly ticketInterval: DurationRange,
    private readonly customerNames: readonly string[],
  ) {}

  public start(): void {
    if (this.timerId === null) this.scheduleNext();
  }

  public stop(): void {
    if (this.timerId !== null) this.ports.scheduler.cancel(this.timerId);
    this.timerId = null;
  }

  private scheduleNext(): void {
    const interval =
      this.ticketInterval.minMs +
      this.ports.random.next() *
        (this.ticketInterval.maxMs - this.ticketInterval.minMs);
    this.timerId = this.ports.scheduler.schedule(() => {
      const newTicket: Ticket = {
        id: `t-${this.nextTicketNumber++}`,
        customerName: this.getRandomElement(this.customerNames),
        channel: this.getRandomElement(TicketChannel.options),
        priority: this.getRandomElement(TicketPriority.options),
        status: 'waiting',
        createdAt: this.ports.clock.now(),
        assignedOperatorId: null,
        assignedAt: null,
        closedAt: null,
      };
      this.context.state.addTicket(newTicket);
      this.context.emit({
        recipient: { kind: 'all' },
        event: { event: 'ticket.created', data: newTicket },
      });
      autoAssign(this.context);
      this.timerId = null;
      this.scheduleNext();
    }, interval);
  }

  private getRandomElement<T>(list: readonly T[]) {
    const index = Math.floor(this.ports.random.next() * list.length);
    return list[index];
  }
}
