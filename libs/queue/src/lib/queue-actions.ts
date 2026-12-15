import {
  AssignmentMode,
  ConnectionState,
  Operator,
  OperatorStatus,
  Snapshot,
  Ticket,
} from '@livedesk/models';
import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Rejection } from './queue-state';

export type SettableOperatorStatus = Exclude<OperatorStatus, 'busy'>;

export const SocketActions = createActionGroup({
  source: 'Socket',
  events: {
    'Snapshot Received': props<{ snapshot: Snapshot }>(),
    'Ticket Created': props<{ ticket: Ticket }>(),
    'Ticket Assigned': props<{ ticket: Ticket }>(),
    'Ticket Requeued': props<{ ticket: Ticket }>(),
    'Ticket Closed': props<{ ticket: Ticket }>(),
    'Operator Status Changed': props<{ operator: Operator }>(),
    'Assignment Mode Changed': props<{ mode: AssignmentMode }>(),
    'Command Rejected': props<{ rejection: Rejection }>(),
  },
});

export const ConnectionActions = createActionGroup({
  source: 'Connection',
  events: {
    'State Changed': props<{ state: ConnectionState }>(),
  },
});

export const QueuePageActions = createActionGroup({
  source: 'Queue Page',
  events: {
    'Assign Ticket': props<{ ticketId: string; operatorId: string }>(),
    'Set Assignment Mode': props<{ mode: AssignmentMode }>(),
  },
});

export const OperatorPanelActions = createActionGroup({
  source: 'Operator Panel',
  events: {
    'Close Ticket': props<{ ticketId: string }>(),
    'Set Status': props<{ status: SettableOperatorStatus }>(),
  },
});

export const NotificationActions = createActionGroup({
  source: 'Notification',
  events: {
    'Rejection Dismissed': emptyProps(),
  },
});
