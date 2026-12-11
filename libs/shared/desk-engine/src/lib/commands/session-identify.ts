import { CommandContext, CommandData } from './command-context';
import { SessionId } from '../emitter/engine-emitter';

export function sessionIdentify(
  { state, sessions, reject }: CommandContext,
  sessionId: SessionId,
  data: CommandData<'session.identify'>,
): void {
  if (data.role === 'operator' && !state.hasOperator(data.operatorId)) {
    reject(sessionId, 'session.identify', 'operator-not-found');
    return;
  }
  sessions.setRole(sessionId, data);
}
