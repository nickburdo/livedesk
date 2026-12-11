import { CommandContext } from './command-context';
import { SessionId } from '../emitter/engine-emitter';

export function snapshotRequest(
  { state, emit }: CommandContext,
  sessionId: SessionId,
): void {
  emit({
    recipient: { kind: 'session', sessionId },
    event: {
      event: 'snapshot',
      data: state.getSnapshot(),
    },
  });
}
