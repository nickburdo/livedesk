import { CommandContext, CommandData } from './command-context';

export function assignmentSetMode(
  { state, emit }: CommandContext,
  data: CommandData<'assignment.set-mode'>,
): void {
  if (data.mode === state.getAssignmentMode()) return;

  state.setAssignmentMode(data.mode);
  emit({
    recipient: { kind: 'all' },
    event: {
      event: 'assignment.mode-changed',
      data: { mode: data.mode },
    },
  });
}
