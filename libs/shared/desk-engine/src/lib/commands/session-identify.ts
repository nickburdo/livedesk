import { CommandContext, CommandData } from './command-context';
import { SessionId } from '../emitter/engine-emitter';
import { autoAssign } from '../assignment/auto-assign';

export function sessionIdentify(
  ctx: CommandContext,
  sessionId: SessionId,
  data: CommandData<'session.identify'>,
): void {
  const { state, sessions, reject, gracePeriod } = ctx;
  if (data.role === 'operator' && !state.hasOperator(data.operatorId)) {
    reject(sessionId, 'session.identify', 'operator-not-found');
    return;
  }

  const lastSession = sessions.find(sessionId);
  sessions.setRole(sessionId, data);

  let graceCancelled = false;

  if (data.role === 'operator' && gracePeriod.isRunning(data.operatorId)) {
    gracePeriod.cancel(data.operatorId);
    graceCancelled = true;
  }

  if (
    lastSession?.role === 'operator' &&
    !sessions.hasOperator(lastSession.operatorId)
  )
    gracePeriod.begin(lastSession.operatorId);

  if (graceCancelled) autoAssign(ctx);
}
