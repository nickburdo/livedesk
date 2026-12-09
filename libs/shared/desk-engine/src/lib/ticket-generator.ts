import { EngineEvent } from './engine-emitter';
import { DeskState } from './desk-state';
import { EnginePorts, TimerId } from './ports';
import { Ticket, TicketChannel, TicketPriority } from '@livedesk/models';
import { DurationRange } from './engine-config';

export class TicketGenerator {
  private timerId: TimerId | null = null;
  private nextTicketNumber = 1;

  constructor(
    private readonly state: DeskState,
    private readonly ports: EnginePorts,
    private readonly emit: (event: EngineEvent) => void,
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
      this.state.addTicket(newTicket);
      this.emit({
        recipient: { kind: 'all' },
        event: { event: 'ticket.created', data: newTicket },
      });
      this.timerId = null;
      this.scheduleNext();
    }, interval);
  }

  private getRandomElement<T>(list: readonly T[]) {
    const index = Math.floor(this.ports.random.next() * list.length);
    return list[index];
  }
}
