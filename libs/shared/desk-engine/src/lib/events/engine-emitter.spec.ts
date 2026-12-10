import { EngineEmitter, EngineEvent, EngineListener } from './engine-emitter';
import { Mock } from 'vitest';

describe('EngineEmitter', () => {
  let emitter: EngineEmitter;
  let listener1: Mock<EngineListener>;
  let listener2: Mock<EngineListener>;
  const engineEvent: EngineEvent = {
    recipient: { kind: 'all' },
    event: { event: 'assignment.mode-changed', data: { mode: 'manual' } },
  };

  beforeEach(() => {
    emitter = new EngineEmitter();
    listener1 = vi.fn();
    listener2 = vi.fn();
  })

  it('listener receives the correct event', () => {
    emitter.subscribe(listener1);
    emitter.emit(engineEvent);

    expect(listener1).toHaveBeenCalledExactlyOnceWith(engineEvent);
  });

  it('multiple listeners receive the same event', () => {
    emitter.subscribe(listener1);
    emitter.subscribe(listener2);
    emitter.emit(engineEvent);

    expect(listener1).toHaveBeenCalledExactlyOnceWith(engineEvent);
    expect(listener2).toHaveBeenCalledExactlyOnceWith(engineEvent);
  });

  it('listener does not receive the event after unsubscribe', () => {
    const unsubscribe = emitter.subscribe(listener1);
    emitter.subscribe(listener2);

    unsubscribe();
    emitter.emit(engineEvent);

    expect(listener1).not.toHaveBeenCalled();
    expect(listener2).toHaveBeenCalledExactlyOnceWith(engineEvent);
  });
});
