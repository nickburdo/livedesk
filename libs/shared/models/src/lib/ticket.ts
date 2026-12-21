import * as z from 'zod';

export const TicketPriority = z.enum(['low', 'normal', 'high']);
export type TicketPriority = z.infer<typeof TicketPriority>;

export const TicketChannel = z.enum(['call', 'chat']);
export type TicketChannel = z.infer<typeof TicketChannel>;

export const TicketStatus = z.enum(['waiting', 'in_progress', 'closed']);
export type TicketStatus = z.infer<typeof TicketStatus>;

export const Ticket = z
  .object({
    id: z.string(),
    customerName: z.string(),
    channel: TicketChannel,
    priority: TicketPriority,
    status: TicketStatus,
    createdAt: z.number(),
    assignedOperatorId: z.string().nullable(),
    assignedAt: z.number().nullable(),
    closedAt: z.number().nullable(),
  })
  .readonly();

export type Ticket = z.infer<typeof Ticket>;
