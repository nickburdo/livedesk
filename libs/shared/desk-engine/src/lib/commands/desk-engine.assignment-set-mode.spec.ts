import { identify, startAndConnect } from '../testing-kit/engine-test-kit';

describe('DeskEngine assignment.set-mode', () => {
  it('changes mode', () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'supervisor' });
    engine.handleCommand('s1', {
      event: 'assignment.set-mode',
      data: { mode: 'manual' },
    });

    expect(engine.getSnapshot().assignmentMode).toBe('manual');
    expect(listener).toHaveBeenCalledExactlyOnceWith({
      recipient: { kind: 'all' },
      event: {
        event: 'assignment.mode-changed',
        data: { mode: 'manual' },
      },
    });
  });

  it('does not emit when mode is not changed', () => {
    const { engine, listener } = startAndConnect('s1');
    identify(engine, 's1', { role: 'supervisor' });
    engine.handleCommand('s1', {
      event: 'assignment.set-mode',
      data: { mode: 'auto' },
    });

    expect(engine.getSnapshot().assignmentMode).toBe('auto');
    expect(listener).not.toHaveBeenCalled();
  });
});
