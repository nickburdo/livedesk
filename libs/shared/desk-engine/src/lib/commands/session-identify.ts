import { CommandContext, CommandData } from './command-context';
import { SessionId } from '../emitter/engine-emitter';

export function sessionIdentify(
  { state, sessions, reject, gracePeriod }: CommandContext,
  sessionId: SessionId,
  data: CommandData<'session.identify'>,
): void {
  if (data.role === 'operator' && !state.hasOperator(data.operatorId)) {
    reject(sessionId, 'session.identify', 'operator-not-found');
    return;
  }

  const lastSession = sessions.find(sessionId);
  sessions.setRole(sessionId, data);

  if (data.role === 'operator') gracePeriod.cancel(data.operatorId);

  if (lastSession?.role === 'operator') {
    if (
      (data.role === 'operator' &&
        data.operatorId === lastSession.operatorId) ||
      sessions.hasOperator(lastSession.operatorId)
    )
      return;

    gracePeriod.begin(lastSession.operatorId);
  }
}
