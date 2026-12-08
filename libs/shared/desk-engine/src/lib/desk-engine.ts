import {
  ClientCommand,
  ClientCommandName,
  RejectionReason,
  Snapshot,
} from '@livedesk/models';
import { Clock, Random, Scheduler } from './ports';
import { DEFAULT_ENGINE_CONFIG, EngineConfig } from './engine-config';
import {
  EngineEmitter,
  EngineEvent,
  EngineListener,
  SessionId,
} from './engine-emitter';
import { assertNever } from './assert-never';
import { SessionTable } from './session-table';
import { commandAccess } from './command-access';
import { DeskState } from './desk-state';
import { CommandContext, CommandData } from './commands/command-context';
import { sessionIdentify } from './commands/session-identify';

export interface EnginePorts {
  readonly clock: Clock;
  readonly random: Random;
  readonly scheduler: Scheduler;
}

export class DeskEngine {
  private readonly emitter = new EngineEmitter();
  private readonly sessions = new SessionTable();
  private readonly state: DeskState;
  private readonly commandContext: CommandContext;

  constructor(
    private readonly ports: EnginePorts,
    private readonly config: EngineConfig = DEFAULT_ENGINE_CONFIG,
  ) {
    const now = ports.clock.now();
    this.state = new DeskState(config.operators, now);
    this.commandContext = {
      state: this.state,
      sessions: this.sessions,
      clock: ports.clock,
      emit: (event: EngineEvent) => this.emitter.emit(event),
      reject: (sessionId, command, reason) =>
        this.reject(sessionId, command, reason),
    };
  }

  public subscribe(listener: EngineListener): () => void {
    return this.emitter.subscribe(listener);
  }

  public connect(sessionId: SessionId): void {
    this.sessions.open(sessionId);
  }

  public disconnect(sessionId: SessionId): void {
    this.sessions.close(sessionId);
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
        this.handleSnapshotRequest(sessionId);
        break;
      case 'ticket.assign':
        this.handleTicketAssign(sessionId, command.data);
        break;
      case 'ticket.close':
        this.handleTicketClose(sessionId, command.data);
        break;
      case 'operator.set-status':
        this.handleOperatorSetStatus(sessionId, command.data);
        break;
      case 'assignment.set-mode':
        this.handleAssignmentSetMode(sessionId, command.data);
        break;

      default:
        assertNever(command);
    }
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

  private handleSnapshotRequest(sessionId: SessionId): void {
    this.emitter.emit({
      recipient: { kind: 'session', sessionId },
      event: {
        event: 'snapshot',
        data: this.state.getSnapshot(),
      },
    });
  }

  private handleTicketAssign(
    sessionId: SessionId,
    data: CommandData<'ticket.assign'>,
  ): void {
    // coming soon
  }

  private handleTicketClose(
    sessionId: SessionId,
    data: CommandData<'ticket.close'>,
  ): void {
    // coming soon
  }

  private handleOperatorSetStatus(
    sessionId: SessionId,
    data: CommandData<'operator.set-status'>,
  ): void {
    // coming soon
  }

  private handleAssignmentSetMode(
    sessionId: SessionId,
    data: CommandData<'assignment.set-mode'>,
  ): void {
    // coming soon
  }
}
