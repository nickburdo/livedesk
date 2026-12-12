import { Scheduler, TimerId } from '../ports/ports';
import { CommandContext } from '../commands/command-context';
import { isRealOperator } from './is-real-operator';
import { Ticket, Operator } from '@livedesk/models';
import { autoAssign } from '../assignment/auto-assign';

export class GracePeriod {
  private started = false;
  private readonly timers = new Map<string, TimerId>();

  constructor(
    private readonly scheduler: Scheduler,
    private readonly disconnectGrace: number,
    private readonly onExpire: (operatorId: string) => void,
  ) {}

  public begin(operatorId: string): void {
    if (!this.started || this.timers.has(operatorId)) return;

    const timerId = this.scheduler.schedule(
      () => this.expire(operatorId),
      this.disconnectGrace,
    );
    this.timers.set(operatorId, timerId);
  }

  public cancel(operatorId: string): void {
    const timerId = this.timers.get(operatorId);
    if (timerId !== undefined) {
      this.scheduler.cancel(timerId);
      this.timers.delete(operatorId);
    }
  }

  public isRunning(operatorId: string): boolean {
    return this.timers.has(operatorId);
  }

  public start(): void {
    this.started = true;
  }

  public stop(): void {
    this.started = false;
    [...this.timers.values()].forEach((value) => {
      this.scheduler.cancel(value);
    });
    this.timers.clear();
  }

  private expire(operatorId: string): void {
    this.timers.delete(operatorId);
    this.onExpire(operatorId);
  }
}

export function releaseOperator(ctx: CommandContext, operatorId: string): void {
  if (isRealOperator(ctx, operatorId)) return;

  const operator = ctx.state.getOperator(operatorId);

  if (!operator || operator.status === 'offline') return;

  const lastStatus = operator.status;
  if (lastStatus === 'busy') {
    if (!operator.currentTicketId) return;
    const ticket = ctx.state.getTicket(operator.currentTicketId);
    if (!ticket) return;
    const updatedTicket: Ticket = {
      ...ticket,
      status: 'waiting',
      assignedOperatorId: null,
      assignedAt: null,
    };
    ctx.state.setTicket(updatedTicket);
    ctx.emit({
      event: { event: 'ticket.requeued', data: updatedTicket },
      recipient: { kind: 'all' },
    });
  }
  const updatedOperator: Operator = {
    ...operator,
    status: 'offline',
    currentTicketId: null,
    idleSince: null,
  };
  ctx.state.setOperator(updatedOperator);
  ctx.emit({
    event: { event: 'operator.status-changed', data: updatedOperator },
    recipient: { kind: 'all' },
  });

  if (lastStatus === 'busy') autoAssign(ctx);
}
