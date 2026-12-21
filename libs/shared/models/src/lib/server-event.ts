import * as z from 'zod';
import { Snapshot } from './snapshot';
import { Ticket } from './ticket';
import { AssignmentMode } from './assignment';
import { Operator } from './operator';
import { ClientCommandName } from './client-command';

export const RejectionReason = z.enum([
  'not-identified',
  'forbidden-for-role',
  'operator-not-found',
  'ticket-not-found',
  'ticket-not-waiting',
  'operator-not-online',
  'ticket-not-in-progress',
  'not-assigned-operator',
  'operator-busy',
]);
export type RejectionReason = z.infer<typeof RejectionReason>;

export const ServerEvent = z.discriminatedUnion('event', [
  z.object({ event: z.literal('snapshot'), data: Snapshot }).readonly(),
  z.object({ event: z.literal('ticket.created'), data: Ticket }).readonly(),
  z.object({ event: z.literal('ticket.assigned'), data: Ticket }).readonly(),
  z.object({ event: z.literal('ticket.requeued'), data: Ticket }).readonly(),
  z.object({ event: z.literal('ticket.closed'), data: Ticket }).readonly(),
  z
    .object({ event: z.literal('operator.status-changed'), data: Operator })
    .readonly(),
  z
    .object({
      event: z.literal('assignment.mode-changed'),
      data: z.object({ mode: AssignmentMode }).readonly(),
    })
    .readonly(),
  z
    .object({
      event: z.literal('command.rejected'),
      data: z
        .object({
          command: ClientCommandName,
          reason: RejectionReason,
        })
        .readonly(),
    })
    .readonly(),
]);
export type ServerEvent = z.infer<typeof ServerEvent>;
export type ServerEventName = ServerEvent['event'];
