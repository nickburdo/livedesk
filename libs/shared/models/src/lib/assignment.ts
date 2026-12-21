import * as z from 'zod';

export const AssignmentMode = z.enum(['auto', 'manual']);

export type AssignmentMode = z.infer<typeof AssignmentMode>;
