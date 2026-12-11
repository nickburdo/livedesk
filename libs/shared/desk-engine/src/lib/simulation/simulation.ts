import { CommandContext } from '../commands/command-context';
import { DurationRange } from '../engine-config';
import { EnginePorts } from '../ports/ports';
import { EngineEvent } from '../emitter/engine-emitter';
import { Operator, OperatorStatus } from '@livedesk/models';
import { closeAssignedTicket } from '../commands/close-assigned-ticket';
import { autoAssign } from '../assignment/auto-assign';

export class Simulation {
  private started = false;
  private readonly timers = new Map<string, number>();

  constructor(
    private readonly ctx: CommandContext,
    private readonly ports: EnginePorts,
    private readonly handlingTime: DurationRange,
    private readonly breakChance: number,
    private readonly breakDuration: DurationRange,
  ) {}

  public handleEvent(event: EngineEvent): void {
    if (!this.started || event.event.event !== 'operator.status-changed')
      return;

    const operatorId = event.event.data.id;
    const nextStatus = event.event.data.status;
    const currentTimerId = this.timers.get(operatorId);
    if (currentTimerId !== undefined) {
      this.ports.scheduler.cancel(currentTimerId);
      this.timers.delete(operatorId);
    }

    if (this.ctx.sessions.hasOperator(operatorId) || nextStatus === 'online')
      return;

    this.setTimer(operatorId, nextStatus);
  }

  public start(): void {
    if (this.started) return;
    this.started = true;
    this.ctx.state
      .getSnapshot()
      .operators.filter(
        (operator) =>
          !this.ctx.sessions.hasOperator(operator.id) &&
          operator.status !== 'online',
      )
      .forEach((operator) => {
        this.setTimer(operator.id, operator.status);
      });
  }

  public stop(): void {
    this.started = false;
    [...this.timers.values()].forEach((timerId) => {
      this.ports.scheduler.cancel(timerId);
    });
    this.timers.clear();
  }

  private workTimerCallback(operatorId: string): void {
    this.timers.delete(operatorId);
    const operator = this.ctx.state.getOperator(operatorId);
    if (
      !operator ||
      this.ctx.sessions.hasOperator(operatorId) ||
      operator.status !== 'busy'
    )
      return;
    const ticketId = operator.currentTicketId;
    if (ticketId === null) return;
    const ticket = this.ctx.state.getTicket(ticketId);
    if (!ticket) return;
    const newStatus =
      this.ports.random.next() < this.breakChance ? 'break' : 'online';
    closeAssignedTicket(this.ctx, ticket, operator, newStatus);
    if (newStatus === 'online') autoAssign(this.ctx);
  }

  private returnTimerCallback(operatorId: string): void {
    this.timers.delete(operatorId);
    const operator = this.ctx.state.getOperator(operatorId);
    if (
      !operator ||
      this.ctx.sessions.hasOperator(operatorId) ||
      (operator.status !== 'break' && operator.status !== 'offline')
    )
      return;
    const updatedOperator: Operator = {
      ...operator,
      status: 'online',
      idleSince: this.ctx.clock.now(),
    };
    this.ctx.state.setOperator(updatedOperator);
    this.ctx.emit({
      recipient: { kind: 'all' },
      event: { event: 'operator.status-changed', data: updatedOperator },
    });
    autoAssign(this.ctx);
  }

  private getInterval(status: OperatorStatus): number {
    const durationRange =
      status === 'busy' ? this.handlingTime : this.breakDuration;
    const { minMs, maxMs } = durationRange;
    return minMs + this.ports.random.next() * (maxMs - minMs);
  }

  private setTimer(operatorId: string, nextStatus: OperatorStatus): void {
    const timerId = this.ports.scheduler.schedule(
      nextStatus === 'busy'
        ? () => this.workTimerCallback(operatorId)
        : () => this.returnTimerCallback(operatorId),
      this.getInterval(nextStatus),
    );
    this.timers.set(operatorId, timerId);
  }
}
