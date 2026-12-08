import {
  ClientCommand,
  ClientCommandName,
  RejectionReason,
} from '@livedesk/models';
import { DeskState } from '../desk-state';
import { SessionTable } from '../session-table';
import { EngineEvent, SessionId } from '../engine-emitter';
import { Clock } from '../ports';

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
}
