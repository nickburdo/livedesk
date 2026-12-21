import * as z from 'zod';
import { Ticket } from './ticket';
import { Operator } from './operator';
import { AssignmentMode } from './assignment';

export const Snapshot = z
  .object({
    tickets: z.array(Ticket).readonly(),
    operators: z.array(Operator).readonly(),
    assignmentMode: AssignmentMode,
  })
  .readonly();

export type Snapshot = z.infer<typeof Snapshot>;
