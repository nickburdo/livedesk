import { CommandContext } from '../commands/command-context';

export function isRealOperator(
  ctx: CommandContext,
  operatorId: string,
): boolean {
  return (
    ctx.sessions.hasOperator(operatorId) ||
    ctx.gracePeriod.isRunning(operatorId)
  );
}
