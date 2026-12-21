import * as z from 'zod';

export const OperatorStatus = z.enum(['online', 'busy', 'break', 'offline']);
export type OperatorStatus = z.infer<typeof OperatorStatus>;

export const Operator = z
  .object({
    id: z.string(),
    name: z.string(),
    status: OperatorStatus,
    currentTicketId: z.string().nullable(),
    idleSince: z.number().nullable(),
  })
  .readonly();

export type Operator = z.infer<typeof Operator>;
