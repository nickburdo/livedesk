import * as z from 'zod';
import { SessionRole } from './session';
import { OperatorStatus } from './operator';
import { AssignmentMode } from './assignment';

export const ClientCommandName = z.enum([
  'session.identify',
  'snapshot.request',
  'ticket.assign',
  'ticket.close',
  'operator.set-status',
  'assignment.set-mode',
]);
export type ClientCommandName = z.infer<typeof ClientCommandName>;

export const ClientCommand = z.discriminatedUnion('event', [
  z
    .object({ event: z.literal('session.identify'), data: SessionRole })
    .readonly(),
  z.object({ event: z.literal('snapshot.request'), data: z.null() }).readonly(),
  z
    .object({
      event: z.literal('ticket.assign'),
      data: z
        .object({
          ticketId: z.string(),
          operatorId: z.string(),
        })
        .readonly(),
    })
    .readonly(),
  z
    .object({
      event: z.literal('ticket.close'),
      data: z.object({ ticketId: z.string() }).readonly(),
    })
    .readonly(),
  z
    .object({
      event: z.literal('operator.set-status'),
      data: z.object({ status: OperatorStatus.exclude(['busy']) }).readonly(),
    })
    .readonly(),
  z
    .object({
      event: z.literal('assignment.set-mode'),
      data: z.object({ mode: AssignmentMode }).readonly(),
    })
    .readonly(),
]);

export type ClientCommand = z.infer<typeof ClientCommand>;
