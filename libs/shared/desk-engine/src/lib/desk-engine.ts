import {
  AssignmentMode,
  ClientCommand,
  ClientCommandName,
  Operator,
  RejectionReason,
  SessionRole,
  Snapshot,
  Ticket,
} from '@livedesk/models';
import { Clock, Random, Scheduler } from './ports';
import { DEFAULT_ENGINE_CONFIG, EngineConfig } from './engine-config';
import { EngineEmitter, EngineListener, SessionId } from './engine-emitter';
import { assertNever } from './assert-never';

export interface EnginePorts {
  readonly clock: Clock;
  readonly random: Random;
  readonly scheduler: Scheduler;
}

type CommandData<E extends ClientCommandName> = Extract<
  ClientCommand,
  { event: E }
>['data'];

// Commands any session may send, even without a role
const COMMON_COMMANDS: readonly ClientCommandName[] = [
  'session.identify',
  'snapshot.request',
];

const ALLOWED_COMMANDS: Readonly<
  Record<SessionRole['role'], readonly ClientCommandName[]>
> = {
  supervisor: [...COMMON_COMMANDS, 'ticket.assign', 'assignment.set-mode'],
  operator: [...COMMON_COMMANDS, 'ticket.close', 'operator.set-status'],
};

export class DeskEngine {
  private readonly tickets = new Map<string, Ticket>();
  private readonly operators = new Map<string, Operator>();
  private assignmentMode: AssignmentMode = 'auto';
  private readonly emitter = new EngineEmitter();
  private readonly sessions = new Map<SessionId, SessionRole | null>();

  constructor(
    private readonly ports: EnginePorts,
    private readonly config: EngineConfig = DEFAULT_ENGINE_CONFIG,
  ) {
    const now = ports.clock.now();
    for (const seed of config.operators) {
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

  public subscribe(listener: EngineListener): () => void {
    return this.emitter.subscribe(listener);
  }

  public connect(sessionId: SessionId): void {
    if (this.sessions.has(sessionId)) return; // already open: keep its role
    this.sessions.set(sessionId, null);
  }

  public disconnect(sessionId: SessionId): void {
    this.sessions.delete(sessionId);
  }

  public handleCommand(sessionId: SessionId, command: ClientCommand): void {
    if (!this.sessions.has(sessionId)) {
      this.reject(sessionId, command.event, 'not-identified');
      return;
    }

    const role = this.sessions.get(sessionId)?.role ?? null;

    if (!COMMON_COMMANDS.includes(command.event) && !role) {
      this.reject(sessionId, command.event, 'not-identified');
      return;
    }

    if (role && !ALLOWED_COMMANDS[role].includes(command.event)) {
      this.reject(sessionId, command.event, 'forbidden-for-role');
      return;
    }

    switch (command.event) {
      case 'session.identify':
        this.handleSessionIdentify(sessionId, command.data);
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

  private handleSessionIdentify(sessionId: SessionId, data: SessionRole): void {
    if (data.role === 'operator' && !this.operators.has(data.operatorId)) {
      this.reject(sessionId, 'session.identify', 'operator-not-found');
      return;
    }
    this.sessions.set(sessionId, data);
  }

  private handleSnapshotRequest(sessionId: SessionId): void {
    this.emitter.emit({
      recipient: { kind: 'session', sessionId },
      event: {
        event: 'snapshot',
        data: this.getSnapshot(),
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
