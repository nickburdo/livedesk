import { DEFAULT_ENGINE_CONFIG, EngineConfig } from './engine-config';
import { DeskEngine } from './desk-engine';
import { EngineEvent, EngineListener, SessionId } from './engine-emitter';
import { FakeTime } from './fake-time';
import { FakeRandom } from './fake-random';
import type { Mock } from 'vitest';
import {
  AssignmentMode,
  ClientCommandName,
  RejectionReason,
  ServerEvent,
  ServerEventName,
  SessionRole,
} from '@livedesk/models';

type EngineEventOf<N extends ServerEventName> = EngineEvent & {
  readonly event: Extract<ServerEvent, { event: N }>;
};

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
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
) {
  const { engine, time } = createEngine(config, randomValues);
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

export function setAssignmentMode(
  engine: DeskEngine,
  sessionId: SessionId,
  mode: AssignmentMode,
) {
  engine.handleCommand(sessionId, {
    event: 'assignment.set-mode',
    data: { mode },
  });
}

export function assignTicket(
  engine: DeskEngine,
  sessionId: SessionId,
  ticketId: string,
  operatorId: string,
) {
  engine.handleCommand(sessionId, {
    event: 'ticket.assign',
    data: { ticketId, operatorId },
  });
}

export function closeTicket(
  engine: DeskEngine,
  sessionId: SessionId,
  ticketId: string,
) {
  engine.handleCommand(sessionId, {
    event: 'ticket.close',
    data: { ticketId },
  });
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

export function getAllEvents(listener: Mock<EngineListener>): EngineEvent[] {
  return listener.mock.calls.map(([output]) => output);
}

export function getEvents<N extends ServerEventName>(
  listener: Mock<EngineListener>,
  name: N,
): EngineEventOf<N>[] {
  return getAllEvents(listener).filter(
    (output): output is EngineEventOf<N> => output.event.event === name,
  );
}

export function getRejections(listener: Mock<EngineListener>) {
  return listener.mock.calls.filter(
    ([output]) => output.event.event === 'command.rejected',
  );
}

export function getCreatedTickets(listener: Mock<EngineListener>) {
  return listener.mock.calls.filter(
    ([output]) => output.event.event === 'ticket.created',
  );
}

export function startAndGenerateTicket() {
  const { engine, listener, time } = startAndConnect('s1', [0]);
  engine.start();
  identify(engine, 's1', { role: 'supervisor' });
  engine.handleCommand('s1', {
    event: 'assignment.set-mode',
    data: { mode: 'manual' },
  });
  engine.connect('s2');
  identify(engine, 's2', { role: 'operator', operatorId: 'op-1' });
  time.advance(3000);
  listener.mockClear();

  return { engine, listener, time };
}

export function ticketClosePrepare(
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
) {
  const { engine, listener, time } = startAndConnect('s1', [0], config);
  identify(engine, 's1', { role: 'supervisor' });
  setAssignmentMode(engine, 's1', 'manual');
  engine.connect('s2');
  identify(engine, 's2', { role: 'operator', operatorId: 'op-1' });
  engine.connect('s3');
  identify(engine, 's3', { role: 'operator', operatorId: 'op-2' });
  engine.start();
  time.advance(3000);
  assignTicket(engine, 's1', 't-1', 'op-1');
  listener.mockClear();

  return { engine, listener, time };
}
