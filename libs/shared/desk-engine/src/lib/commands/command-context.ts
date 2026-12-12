import {
  ClientCommand,
  ClientCommandName,
  RejectionReason,
} from '@livedesk/models';
import { DeskState } from '../state/desk-state';
import { SessionTable } from '../sessions/session-table';
import { EngineEvent, SessionId } from '../emitter/engine-emitter';
import { Clock } from '../ports/ports';
import { GracePeriod } from '../sessions/grace-period';

export type CommandData<E extends ClientCommandName> = Extract<
  ClientCommand,
  { event: E }
>['data'];

export interface CommandContext {
  readonly state: DeskState;
  readonly sessions: SessionTable;
  readonly clock: Clock;
  readonly emit: (event: EngineEvent) => void;
  readonly reject: (
    sessionId: SessionId,
    command: ClientCommandName,
    reason: RejectionReason,
  ) => void;
  readonly gracePeriod: GracePeriod;
}
