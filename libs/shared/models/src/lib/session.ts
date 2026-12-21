import * as z from 'zod';

export const SessionRole = z.discriminatedUnion('role', [
  z
    .object({
      role: z.literal('supervisor'),
    })
    .readonly(),
  z
    .object({
      role: z.literal('operator'),
      operatorId: z.string(),
    })
    .readonly(),
]);

export type SessionRole = z.infer<typeof SessionRole>;
