import {
  ServerEvent,
  Ticket,
  Operator,
  AssignmentMode,
  ConnectionState,
} from '@livedesk/models';
import { createEntityAdapter, EntityState } from '@ngrx/entity';

export type Rejection = Extract<
  ServerEvent,
  { event: 'command.rejected' }
>['data'];

export interface QueueState {
  readonly tickets: EntityState<Ticket>;
  readonly operators: EntityState<Operator>;
  readonly assignmentMode: AssignmentMode;
  readonly connectionState: ConnectionState;
  readonly synced: boolean;
  readonly lastRejection: Rejection | null;
}

export const ticketsAdapter = createEntityAdapter<Ticket>();
export const operatorsAdapter = createEntityAdapter<Operator>();

export const initialQueueState: QueueState = {
  tickets: ticketsAdapter.getInitialState(),
  operators: operatorsAdapter.getInitialState(),
  assignmentMode: 'auto',
  connectionState: 'offline',
  synced: false,
  lastRejection: null,
};
