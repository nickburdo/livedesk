import { startAndConnect } from '../testing-kit/engine-test-kit';

describe('DeskEngine snapshot.request', () => {
  it('a session without role emits snapshot', () => {
    const { engine, listener } = startAndConnect('s1');
    engine.handleCommand('s1', { event: 'snapshot.request', data: null });

    expect(listener).toHaveBeenCalledExactlyOnceWith({
      recipient: { kind: 'session', sessionId: 's1' },
      event: {
        event: 'snapshot',
        data: engine.getSnapshot(),
      },
    });
  });
});
