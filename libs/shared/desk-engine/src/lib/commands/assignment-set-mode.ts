import { CommandContext, CommandData } from './command-context';
import { autoAssign } from '../assignment/auto-assign';

export function assignmentSetMode(
  ctx: CommandContext,
  data: CommandData<'assignment.set-mode'>,
): void {
  const { state, emit } = ctx;
  if (data.mode === state.getAssignmentMode()) return;

  state.setAssignmentMode(data.mode);
  emit({
    recipient: { kind: 'all' },
    event: {
      event: 'assignment.mode-changed',
      data: { mode: data.mode },
    },
  });

  if (data.mode === 'auto') {
    autoAssign(ctx);
  }
}
