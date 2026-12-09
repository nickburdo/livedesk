import { DEFAULT_ENGINE_CONFIG, EngineConfig } from './engine-config';
import { DeskEngine } from './desk-engine';
import { EngineEvent, EngineListener, SessionId } from './engine-emitter';
import { FakeTime } from './fake-time';
import { FakeRandom } from './fake-random';
import type { Mock } from 'vitest';
import {
  ClientCommandName,
  RejectionReason,
  SessionRole,
} from '@livedesk/models';

export const CREATED_AT = 5000;

export function createEngine(
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
  randomValues?: readonly number[],
) {
  const time = new FakeTime();
  time.advance(CREATED_AT); // the clock moved before the engine was created
  const engine = new DeskEngine(
    { clock: time, random: new FakeRandom(randomValues), scheduler: time },
    config,
  );
  return { engine, time };
}

export function startAndConnect(
  sessionId: SessionId,
  randomValues?: readonly number[],
) {
  const { engine, time } = createEngine(DEFAULT_ENGINE_CONFIG, randomValues);
  const listener = vi.fn<EngineListener>();
  engine.subscribe(listener);
  engine.connect(sessionId);
  return { engine, listener, time };
}

export function identify(
  engine: DeskEngine,
  sessionId: SessionId,
  role: SessionRole,
): void {
  engine.handleCommand(sessionId, { event: 'session.identify', data: role });
}

export function getRejectEvent(
  sessionId: SessionId,
  command: ClientCommandName,
  reason: RejectionReason,
): EngineEvent {
  return {
    recipient: { kind: 'session', sessionId },
    event: { event: 'command.rejected', data: { command, reason } },
  };
}

export function getRejections(listener: Mock<EngineListener>) {
  return listener.mock.calls.filter(
    ([output]) => output.event.event === 'command.rejected',
  );
}

// IMPORTANT:  `mock.calls` is an array of calls, and each call is an array of arguments
export function getCreatedTickets(listener: Mock<EngineListener>) {
  return listener.mock.calls.filter(
    ([output]) => output.event.event === 'ticket.created',
  );
}
