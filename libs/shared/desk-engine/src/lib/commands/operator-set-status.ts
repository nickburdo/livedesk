import { CommandContext, CommandData } from './command-context';
import { SessionId } from '../emitter/engine-emitter';
import { autoAssign } from '../assignment/auto-assign';

export function operatorSetStatus(
  ctx: CommandContext,
  sessionId: SessionId,
  { status }: CommandData<'operator.set-status'>,
): void {
  const { state, sessions, clock, emit, reject } = ctx;
  const sessionRole = sessions.find(sessionId);

  if (sessionRole?.role !== 'operator') return;

  const operator = state.getOperator(sessionRole.operatorId);

  if (!operator || operator.status === status) return;

  if (operator.status === 'busy') {
    reject(sessionId, 'operator.set-status', 'operator-busy');
    return;
  }

  const updatedOperator = {
    ...operator,
    status,
    currentTicketId: null,
    idleSince: status === 'online' ? clock.now() : null,
  };

  state.setOperator(updatedOperator);

  emit({
    recipient: { kind: 'all' },
    event: { event: 'operator.status-changed', data: updatedOperator },
  });

  if (status === 'online') {
    autoAssign(ctx);
  }
}
