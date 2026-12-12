import {
  ClientCommand,
  ClientCommandName,
  RejectionReason,
  Snapshot,
} from '@livedesk/models';
import { EnginePorts } from './ports/ports';
import { DEFAULT_ENGINE_CONFIG, EngineConfig } from './engine-config';
import {
  EngineEmitter,
  EngineEvent,
  EngineListener,
  SessionId,
} from './emitter/engine-emitter';
import { assertNever } from './utils/assert-never';
import { SessionTable } from './sessions/session-table';
import { commandAccess } from './sessions/command-access';
import { DeskState } from './state/desk-state';
import { CommandContext } from './commands/command-context';
import { sessionIdentify } from './commands/session-identify';
import { snapshotRequest } from './commands/snapshot-request';
import { assignmentSetMode } from './commands/assignment-set-mode';
import { TicketGenerator } from './generator/ticket-generator';
import { ticketAssign } from './commands/ticket-assign';
import { operatorSetStatus } from './commands/operator-set-status';
import { ticketClose } from './commands/ticket-close';
import { Simulation } from './simulation/simulation';
import { GracePeriod, releaseOperator } from './sessions/grace-period';

export class DeskEngine {
  private readonly emitter = new EngineEmitter();
  private readonly sessions = new SessionTable();
  private readonly state: DeskState;
  private readonly commandContext: CommandContext;
  private readonly ticketGenerator: TicketGenerator;
  private readonly simulation: Simulation;
  private readonly gracePeriod: GracePeriod;

  constructor(
    private readonly ports: EnginePorts,
    private readonly config: EngineConfig = DEFAULT_ENGINE_CONFIG,
  ) {
    const now = ports.clock.now();
    this.state = new DeskState(
      config.operators,
      now,
      config.closedTicketsLimit,
    );
    this.gracePeriod = new GracePeriod(
      this.ports.scheduler,
      this.config.disconnectGraceMs,
      (operatorId) => this.onGraceExpired(operatorId),
    );
    this.commandContext = {
      state: this.state,
      sessions: this.sessions,
      clock: ports.clock,
      gracePeriod: this.gracePeriod,
      emit: (event: EngineEvent) => this.emitter.emit(event),
      reject: (sessionId, command, reason) =>
        this.reject(sessionId, command, reason),
    };
    this.ticketGenerator = new TicketGenerator(
      this.commandContext,
      this.ports,
      this.config.ticketInterval,
      this.config.customerNames,
    );
    this.simulation = new Simulation(
      this.commandContext,
      this.ports,
      this.config.handlingTime,
      this.config.breakChance,
      this.config.breakDuration,
    );
    this.emitter.subscribe((event) => this.simulation.handleEvent(event));
  }

  public subscribe(listener: EngineListener): () => void {
    return this.emitter.subscribe(listener);
  }

  public connect(sessionId: SessionId): void {
    this.sessions.open(sessionId);
  }

  public disconnect(sessionId: SessionId): void {
    const lastSession = this.sessions.find(sessionId);
    this.sessions.close(sessionId);

    if (
      lastSession?.role !== 'operator' ||
      this.sessions.hasOperator(lastSession.operatorId)
    )
      return;

    this.gracePeriod.begin(lastSession.operatorId);
  }

  public getSnapshot(): Snapshot {
    return this.state.getSnapshot();
  }

  public handleCommand(sessionId: SessionId, command: ClientCommand): void {
    const session = this.sessions.find(sessionId);
    const rejectReason = commandAccess(session, command.event);

    if (rejectReason) {
      this.reject(sessionId, command.event, rejectReason);
      return;
    }

    switch (command.event) {
      case 'session.identify':
        sessionIdentify(this.commandContext, sessionId, command.data);
        break;
      case 'snapshot.request':
        snapshotRequest(this.commandContext, sessionId);
        break;
      case 'ticket.assign':
        ticketAssign(this.commandContext, sessionId, command.data);
        break;
      case 'ticket.close':
        ticketClose(this.commandContext, sessionId, command.data);
        break;
      case 'operator.set-status':
        operatorSetStatus(this.commandContext, sessionId, command.data);
        break;
      case 'assignment.set-mode':
        assignmentSetMode(this.commandContext, command.data);
        break;

      default:
        assertNever(command);
    }
  }

  public start(): void {
    this.ticketGenerator.start();
    this.simulation.start();
    this.gracePeriod.start();
  }

  public stop(): void {
    this.ticketGenerator.stop();
    this.simulation.stop();
    this.gracePeriod.stop();
  }

  private reject(
    sessionId: SessionId,
    command: ClientCommandName,
    reason: RejectionReason,
  ): void {
    this.emitter.emit({
      recipient: { kind: 'session', sessionId },
      event: { event: 'command.rejected', data: { command, reason } },
    });
  }

  private onGraceExpired(operatorId: string): void {
    releaseOperator(this.commandContext, operatorId);
    this.simulation.syncOperator(operatorId);
  }
}
